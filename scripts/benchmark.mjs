import { build } from "esbuild";
import { assets } from "./assets.mjs";
import { corpus } from "./fixtures.mjs";
import { chromium } from "@playwright/test";
import fs from "node:fs";
import { spawn } from "node:child_process";
const parts = assets();
await build({
  entryPoints: ["src/reader.ts"],
  bundle: true,
  format: "esm",
  outfile: "dist/benchmark.js",
  define: { PARTS: JSON.stringify(parts) },
  target: "es2022",
});
fs.writeFileSync(
  "dist/benchmark.html",
  "<!doctype html><title>Local test only</title>",
);
const docs = await corpus();
const server = spawn(process.execPath, ["scripts/serve.mjs"]);
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  const p = await browser.newPage();
  p.on("pageerror", (e) => console.error(e.message.slice(0, 180)));
  p.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text().slice(0, 145));
  });
  await p.goto("http://127.0.0.1:4217/benchmark.html");
  await p.evaluate(async () => {
    const r = await import("/benchmark.js");
    await r.ready;
    globalThis.readTest = r.parseFile;
  });
  await p.context().setOffline(true);
  const stats = {},
    start = Date.now();
  for (const c of docs) {
    const result = await p.evaluate(
      async (c) => {
        const controller = new AbortController();
        const file = new File(
          [Uint8Array.from(atob(c.bytes), (ch) => ch.charCodeAt(0))],
          "example.pdf",
        );
        const r = await Promise.race([
          globalThis.readTest(file, c.lang, controller.signal, () => {}),
          new Promise((_, rej) =>
            setTimeout(() => {
              controller.abort();
              rej(Error("Timeout"));
            }, 25000),
          ),
        ]);
        return r.found;
      },
      {
        bytes: fs.readFileSync(c.path).toString("base64"),
        lang: c.spanish ? "spa" : "eng",
      },
    );
    const group = (c.scan ? "scanned" : "text") + (c.held ? " held out" : "");
    const rows = (stats[group] ??= {});
    for (const [key, value] of Object.entries(c.expected)) {
      const row = (rows[key] ??= {
        n: 0,
        correct: 0,
        wrong: 0,
        missing: 0,
        manualReview: 0,
      });
      row.n++;
      const f = result[key];
      if (f?.confirmed) throw Error("Silent acceptance");
      if (!f) row.missing++;
      else if (f.value === value && c.pages[f.page - 1]?.includes(key))
        row.correct++;
      else row.wrong++;
      row.manualReview++;
    }
    console.log(c.path, Object.keys(result).length, Date.now() - start);
  }
  fs.writeFileSync(
    "docs/benchmark.json",
    JSON.stringify(
      {
        engine: "Chromium " + browser.version(),
        timeMs: Date.now() - start,
        documents: docs.length,
        scans: docs.filter((c) => c.scan).length,
        stats,
      },
      null,
      2,
    ),
  );
  if (
    Object.entries(stats).some(
      ([g, s]) =>
        g.startsWith("text") &&
        Object.values(s).some((f) => f.correct / f.n < 0.95),
    )
  )
    throw Error("Check parser recall");
} finally {
  await browser?.close();
  server.kill();
  fs.rmSync("dist/benchmark.js", { force: true });
  fs.rmSync("dist/benchmark.html", { force: true });
}
