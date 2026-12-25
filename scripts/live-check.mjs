// Explicit online QA only. Fixed public selections, no application state.
import assert from "node:assert/strict";
import counties from "../src/counties.json" with { type: "json" };
import { GET } from "../api/market.mjs";
const published = process.argv.includes("--published");
const cases = process.argv.includes("--counties")
  ? counties.map((c, i) => [c, (i % 6) + 1])
  : [
      ["Desoto", 1],
      ["Palm Beach", 2],
      ["Sarasota", 3],
      ["Miami-Dade", 4],
      ["Manatee", 5],
      ["Sarasota", 6],
    ];
for (const [county, profile] of cases) {
  const request = new Request(
    "https://depthfirst.dev/skills/insurance/market?" +
      new URLSearchParams({ county, profile }),
  );
  const r = published
    ? await fetch(request, { signal: AbortSignal.timeout(18000) })
    : await GET(request);
  assert.equal(r.status, 200, county);
  const d = await r.json();
  assert.equal(d.county, county);
  assert.equal(d.profile, String(profile));
  assert.ok(d.rows.length && d.rows.every((x) => x.name && x.sample > 0));
  console.log(county, profile, d.rows.length);
  if (cases.length > 6) await new Promise((done) => setTimeout(done, 850));
}
