import { build } from "esbuild";
import fs from "node:fs";
import { zipSync } from "fflate";
import { createHash } from "node:crypto";
import { assets } from "./assets.mjs";
import { demo, schema } from "../src/core.ts";
import { createPDF } from "../src/outputs.ts";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { z } from "zod";
const dir = "dist/",
  skill = "skills/insurance-renewal-negotiator/",
  read = fs.readFileSync,
  write = fs.writeFileSync;
fs.rmSync(dir, { recursive: true, force: true });
const parts = assets();
fs.mkdirSync("work", { recursive: true });
const prefix = "/skills/insurance/";
await build({
  entryPoints: ["src/main.tsx"],
  outfile: dir + "app.js",
  format: "esm",
  target: "es2022",
  bundle: true,
  minify: true,
  jsx: "automatic",
  define: {
    PARTS: JSON.stringify(parts),
    "process.env.NODE_ENV": '"production"',
  },
  legalComments: "inline",
});
await build({
  entryPoints: ["src/cli.ts"],
  outfile: skill + "scripts/insurance.cjs",
  target: "node24",
  platform: "node",
  bundle: true,
  minify: true,
  format: "cjs",
});
const fonts = ["dm-sans", "manrope"]
  .map(
    (name, i) =>
      `@font-face{font-family:${i ? "Manrope" : "DM"};font-weight:200 900;font-display:swap;src:url(data:font/woff2;base64,${read("node_modules/@fontsource-variable/" + name + "/files/" + name + "-latin-wght-normal.woff2").toString("base64")}) format('woff2')}`,
  )
  .join("");
write(dir + "app.css", fonts + read(dir + "app.css", "utf8"));
write(
  dir + "index.html",
  `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Insurance Renewal Negotiator · DepthFirst</title><link rel="canonical" href="https://depthfirst.dev/skills/insurance"><meta property="og:type" content="website"><meta property="og:url" content="https://depthfirst.dev/skills/insurance"><meta property="og:title" content="Insurance Renewal Negotiator · DepthFirst"><meta property="og:description" content="Compare home and auto quotes, check switching costs and practice asking for matching terms."><meta property="og:image" content="https://depthfirst.dev/skills/insurance/overview.png"><meta name="twitter:card" content="summary_large_image"><meta name="description" content="Check home and auto renewal costs, compare deductibles, draft questions and verify revised offers. PDF and scan processing on your device."><meta name="referrer" content="no-referrer"><link rel="icon" href="data:,"><link rel="stylesheet" href="${prefix}app.css"></head><body><div id="root"><h1>Insurance Renewal Negotiator</h1><p>Compare home and auto insurance renewals, explore Florida sample rates, check discounts and calculate first-year switching costs. Enable JavaScript to review files on this device.</p></div><script type="module" src="${prefix}app.js"></script></body></html>`,
);
fs.copyFileSync("docs/overview.png", dir + "overview.png");
const sample = demo();
write("examples/sarasota.json", JSON.stringify(sample, null, 2) + "\n");
write(
  "examples/schema.json",
  JSON.stringify(z.toJSONSchema(schema), null, 2) + "\n",
);
write(dir + "example.pdf", await createPDF(sample));
for (const [i, o] of sample.offers.entries()) {
  const d = await PDFDocument.create(),
    font = await d.embedFont(StandardFonts.Helvetica);
  for (let j = 1; j <= 2; j++) {
    const p = d.addPage([612, 792]);
    let y = 745;
    for (const line of [
      "SYNTHETIC EXAMPLE  /  " + o.name.toUpperCase(),
      "Training document only     /     page " + j,
      ...Object.values(o.fields)
        .filter((f) => f.page === j)
        .map((f) => f.excerpt),
    ]) {
      p.drawText(line, { font, size: 13, x: 42, y });
      y -= 30;
    }
  }
  write(
    i === 1 ? dir + "sample-policy.pdf" : "work/sample" + i + ".pdf",
    await d.save(),
  );
}
const licenses = [];
for (const name of [
  "react",
  "react-dom",
  "scheduler",
  "lucide-react",
  "@fontsource-variable/manrope",
  "@fontsource-variable/dm-sans",
  "pdf-lib",
  "pdfjs-dist",
  "tesseract.js",
  "tesseract.js-core",
  "@tesseract.js-data/eng",
  "@tesseract.js-data/spa",
  "fflate",
  "zod",
  "@pdf-lib/standard-fonts",
  "@pdf-lib/upng",
  "pako",
  "bmp-js",
  "is-url",
  "wasm-feature-detect",
  "regenerator-runtime",
  "tslib",
]) {
  const p = "node_modules/" + name + "/";
  if (!fs.existsSync(p + "package.json")) continue;
  const parent = JSON.parse(read(p + "package.json", "utf8"));
  const file = fs
    .readdirSync(p)
    .find((f) => /^(licen[sc]e|copyright)(\..+)?$/i.test(f));
  licenses.push(
    name +
      " " +
      parent.version +
      " • " +
      parent.license +
      "\n" +
      (file ? read(p + file, "utf8") : (parent.repository?.url ?? "")),
  );
}
licenses.push(
  read("node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt", "utf8"),
);
write(dir + "licenses.txt", licenses.join("\n\n"));

for (const file of ["sarasota.json", "schema.json", "invalid.json"])
  fs.copyFileSync("examples/" + file, skill + "references/" + file);
fs.copyFileSync("LICENSE", skill + "LICENSE");
write(skill + "NOTICE.txt", read("node_modules/zod/LICENSE"));
fs.copyFileSync("universal-prompt.md", dir + "universal-prompt.md");
const zip = (paths, root, prefix) =>
  zipSync(
    Object.fromEntries(
      paths.map((p) => {
        if (
          !/^[A-Za-z0-9_.-][A-Za-z0-9_./-]*$/.test(p) ||
          p.includes("..") ||
          !fs.lstatSync(root + p).isFile()
        )
          throw Error("Unexpected entry");
        return [prefix + p, read(root + p)];
      }),
    ),
    { mtime: new Date("2026-01-01T12:00:00Z") },
  );
write(
  dir + "insurance-renewal-negotiator.zip",
  zip(
    [
      "SKILL.md",
      "LICENSE",
      "NOTICE.txt",
      "scripts/insurance.cjs",
      "agents/openai.yaml",
      "references/guide.md",
      "references/sarasota.json",
      "references/invalid.json",
      "references/schema.json",
    ],
    skill,
    "insurance-renewal-negotiator/",
  ),
);
if (fs.existsSync("scripts/files.json"))
  write(
    dir + "source.zip",
    zip(
      JSON.parse(read("scripts/files.json")),
      "",
      "insurance-renewal-negotiator/",
    ),
  );
write(
  dir + "SHA256SUMS.txt",
  fs
    .readdirSync(dir)
    .sort()
    .map(
      (f) =>
        createHash("sha256")
          .update(read(dir + f))
          .digest("hex") +
        "  " +
        f,
    )
    .join("\n") + "\n",
);
