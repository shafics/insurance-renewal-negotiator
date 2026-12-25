import fs from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { unzipSync } from "fflate";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
const folder = fs.mkdtempSync(join(tmpdir(), "renewal-")),
  prefix = "insurance-renewal-negotiator/",
  read = fs.readFileSync;
try {
  for (const line of read("dist/SHA256SUMS.txt", "utf8").trim().split("\n")) {
    const [hash, file] = line.split("  ");
    assert.equal(
      createHash("sha256")
        .update(read("dist/" + file))
        .digest("hex"),
      hash,
    );
  }
  for (const [k, v] of Object.entries(
    unzipSync(read("dist/insurance-renewal-negotiator.zip")),
  )) {
    assert.ok(
      k.startsWith(prefix) && !k.includes("..") && /^[\w./-]+$/.test(k),
    );
    const dst = join(folder, k);
    fs.mkdirSync(dirname(dst), { recursive: true });
    fs.writeFileSync(dst, v);
  }
  const run = (args) =>
    JSON.parse(
      execFileSync(process.execPath, ["scripts/insurance.cjs", ...args], {
        cwd: join(folder, prefix),
      }),
    );
  const d = run(["--demo"]);
  assert.deepEqual(run(["--input", "references/sarasota.json"]), d);
  assert.equal(d.versions[3].household, -3000);
  assert.equal(d.versions[2].projected, null);
  const s = unzipSync(read("dist/source.zip"));
  for (const p of JSON.parse(read("scripts/files.json", "utf8")))
    assert.ok(read(p).equals(s[prefix + p]), p);
  console.log("Source, hashes and extracted CLI verified");
} finally {
  fs.rmSync(folder, { recursive: true, force: true });
}
