import test from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  compare,
  manual,
  schema,
  cleared,
  cost,
  read,
} from "../src/core.ts";
import { extract, merge } from "../src/parse.ts";
import {
  quoteDraft,
  summaryRates,
  findings,
  roofScenarios,
  switching,
  renewalDate,
  savedText,
  game,
} from "../src/plan.ts";
import { backup, restore, sheet, reminders } from "../src/outputs.ts";
import { GET } from "../api/market.mjs";
import counties from "../src/counties.json" with { type: "json" };
const compute = (t) => compare(t, t.offers[4], t.offers[1], "2027-01-02");
const field = (text, ocr = false) => extract([{ text, ocr }], "test");
for (const v of ["-$150", "$-150", "−150", "($150)", "150-", "— $150"]) {
  test("signed amounts never become positive · " + v, () => {
    for (const ocr of [true, false]) {
      const f = field("Term premium: " + v, ocr);
      assert.equal(f.premium.state, "Conflicting");
      assert.equal(f.premium.value, v);
      const t = demo();
      const o = merge(t.offers[4], f, "Quote", "proof", 1, "");
      assert.equal(cost(t, o).total, null);
      assert.equal(compare(t, o).projected, null);
    }
  });
}
test("preserves multiple items on one row, table and label evidence", () => {
  const f = field(
    "Coverage A: $500,000   Coverage B: $50,000 | Coverage C: 35,000\nAnnual premium | Hurricane deductible\n$5,250 | 2%",
  );
  assert.deepEqual(
    [
      f.dwelling.value,
      f.other.value,
      f.contents.value,
      f.premium.value,
      f.hurricane.value,
    ],
    ["500000", "50000", "35000", "5250", "2%"],
  );
  assert.equal(f.contents.page, 1);
  assert.equal(f.dwelling.confirmed, false);
  assert.deepEqual(field("Coverage A | Coverage B\n$55,000"), {});
});
test("column conflicts do not choose a winner", () => {
  const f = field("Term premium: 2550   Term premium: 1040");
  assert.equal(f.premium.state, "Conflicting");
});
test("a bad renewal schedule blocks the competing quote", () => {
  const t = demo();
  t.offers[1].fields.schedule = manual("200;200");
  const r = compute(t);
  assert.equal(r.matched, false);
  assert.equal(r.projected, null);
  assert.ok(r.issues.includes("Baseline · Payment schedule mismatch"));
});
test("invalid renewal costs block match even for valid alternative", () => {
  const t = demo();
  delete t.offers[1].fields.auto;
  assert.equal(compute(t).matched, false);
});
for (const v of [
  "Requires inspection before approval",
  "Sujeto a inspección",
  "Roof review needed",
  "No pending conditions except approval",
  "inspection required",
  "none pending unless inspected",
]) {
  test("hold unconfirmed underwriting · " + v, () => {
    const t = demo();
    for (const j of [1, 4]) t.offers[j].fields.conditions = manual(v);
    assert.equal(compute(t).projected, null);
  });
}
test("specific clearances do not trigger underwriting warning", () => {
  for (const v of [
    "No pending conditions",
    "No inspection required.",
    "None",
    "Sin condiciones pendientes",
  ]) {
    const t = demo();
    for (const j of [1, 4]) t.offers[j].fields.conditions = manual(v);
    assert.equal(compute(t).projected, 20000);
  }
});
test("deadline and expiration on either side and same day validity", () => {
  for (const i of [1, 4])
    for (const k of ["deadline", "expires"]) {
      const t = demo();
      t.offers[i].fields[k] = manual("2027-01-01");
      assert.equal(compute(t).matched, false);
      t.offers[i].fields[k] = manual("2027-01-02");
      assert.equal(compute(t).matched, true);
    }
});
test("year one reversal and recurring bundle impact agree with saved fields", () => {
  const t = demo(),
    o = t.offers[4],
    v = { cancellation: "120", overlap: "85", refund: "5", lostBundle: "60" };
  assert.deepEqual(switching(t, o, v), {
    first: -6000,
    net: 20000,
    months: 18,
    yearly: 14000,
    total: 681000,
  });
  assert.equal(switching(t, o, { overlap: "-5" }), null);
  assert.equal(read(o, "cancellation"), "");
  for (const [k, x] of Object.entries(v)) o.fields[k] = manual(x);
  assert.equal(compute(t).projectedFirstYear, -6000);
  assert.equal(compute(t).projected, 14000);
  assert.ok(sheet(t).includes('"-6000"'));
});
test("rejects excessive switching refunds", () => {
  const t = demo();
  t.offers[4].fields.refund = manual("8000");
  assert.equal(compute(t).matched, false);
});
test("hurricane options account for bounds and prior events", () => {
  const o = demo().offers[1];
  assert.deepEqual(
    roofScenarios(o).map((x) => x.value),
    [1000000, 2500000, 5000000],
  );
  o.fields.cap = manual("20000");
  assert.equal(roofScenarios(o)[1].change, 1000000);
  o.fields.priorStorm = manual("yes");
  assert.deepEqual(roofScenarios(o), []);
});
test("discounts detect prior evidence and skip off-topic checks", () => {
  const t = demo(),
    o = t.offers[1],
    list = () => findings(t, o).map((r) => r.title);
  assert.ok(list().includes("Wind mitigation"));
  o.fields.windcredit = manual("yes");
  assert.ok(!list().includes("Wind mitigation"));
  t.state = "GA";
  t.product = "Auto";
  assert.ok(list().includes("Mileage and use"));
  assert.ok(!list().includes("Roof records"));
  o.fields.discounts = manual("Low mileage and safe driver");
  assert.ok(!list().includes("Mileage and use"));
});
test("draft never inserts free-text policy descriptions or sample prices", () => {
  const t = demo(),
    o = t.offers[1];
  o.fields.usage = manual("SECRET");
  o.fields.water = manual("SECRET");
  const s = quoteDraft(t, o, "Carrier A", true);
  assert.ok(s.includes("Carrier A"));
  assert.ok(s.includes("500000"));
  assert.ok(!s.includes("SECRET"));
  assert.equal(game(t, o).length, 3);
});
test("dates and custom reminders including leap year", () => {
  const o = demo().offers[1];
  o.fields.deadline = manual("2027-02-01");
  assert.equal(renewalDate(o, "2027-01-01"), "2027-02-01");
  assert.equal(renewalDate(o, "2027-02-02"), "2027-03-01");
  const f = reminders(o, [60, 30, 15, 15], new Date(), "2028-03-15");
  assert.equal(f.match(/BEGIN:VEVENT/g).length, 3);
  assert.match(f, /20280229/);
  assert.ok(!f.includes(o.name));
});
test("opt-in encrypted payment records reject duplicates and exclude details from share text", async () => {
  const t = demo(),
    r = {
      from: "2025-01-01",
      to: "2025-01-31",
      before: 130000,
      after: 117600,
      attested: true,
    };
  t.outcomes = [r];
  const key = "Example test only!";
  const b = await backup(t, key);
  assert.deepEqual((await restore(b, key)).outcomes, t.outcomes);
  assert.throws(() => schema.parse({ ...t, outcomes: [r, r] }));
  assert.throws(() =>
    schema.parse({ ...t, outcomes: [{ ...r, attested: false }] }),
  );
  const s = savedText(r.before, r.after);
  assert.match(s, /under \$200 less/);
  assert.doesNotMatch(s, /124|1176|1300|2025|Sarasota/);
  assert.ok(!sheet(t).includes(r.from));
});
test("median for odd and even counts and no invalid rates", () => {
  const r = [11, 10, 3, 22].map((sample) => ({ sample }));
  assert.equal(summaryRates(r).median, 1050);
  assert.equal(summaryRates(r.slice(0, 3)).median, 1000);
  assert.equal(summaryRates([]), null);
  assert.equal(summaryRates([{ sample: -1 }]), null);
});
const req = (q) =>
  new Request("https://test.invalid/market?" + q, {
    headers: { Cookie: "private" },
  });
test("fixed destination refuses invalid counties, duplicate queries and private parameters", async () => {
  assert.equal(counties.length, 67);
  for (const q of [
    "county=unknown&profile=6",
    "county=Sarasota&profile=77",
    "county=Sarasota&profile=3&name=a",
    "county=Sarasota&county=Sarasota",
    "county=Sarasota&profile=1&profile=2",
  ])
    assert.equal((await GET(req(q))).status, 400);
});
test("all six example profiles request only public parameters and return minimal fields", async (t) => {
  const f = t.mock.method(globalThis, "fetch", async (u, opts) => {
    assert.equal(u.origin, "https://choices.floir.gov");
    assert.equal(u.searchParams.size, 3);
    assert.equal(u.searchParams.get("county"), "Palm Beach");
    assert.deepEqual(opts.headers, { Accept: "application/json" });
    return Response.json({
      Name: "Palm Beach",
      RateColumn: "Rate",
      Rate2Column: "All Coverages",
      Rates: [{ Name: "Carrier", Rate: 15, Rate2: 40, Url: "unused" }],
    });
  });
  for (let i = 1; i <= 6; i++) {
    const r = await GET(req("county=Palm+Beach&profile=" + i));
    assert.deepEqual((await r.json()).rows, [
      { name: "Carrier", sample: i > 3 ? 15 : 40 },
    ]);
  }
  assert.equal(f.mock.callCount(), 6);
});
test("rejects unexpected upstream data and never guesses a rate", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ Name: "Other", Rates: [] }),
  );
  assert.equal((await GET(req("county=Sarasota&profile=6"))).status, 502);
});

test("equivalent underwriting clearances match across versions", () => {
  const t = demo();
  t.offers[4].fields.conditions = manual("No pending conditions.");
  assert.equal(compute(t).matched, true);
});

test("CHOICES returns Dade for Miami-Dade only", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      Name: "Dade",
      RateColumn: "Rate",
      Rates: [{ Name: "Example", Rate: 1100 }],
    }),
  );
  assert.equal((await GET(req("county=Miami-Dade&profile=4"))).status, 200);
  assert.equal((await GET(req("county=Broward&profile=4"))).status, 502);
});

test("DeSoto sample response uses different capitalization from the selector", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      Name: "DeSoto",
      RateColumn: "Rate",
      Rates: [{ Name: "Example", Rate: 1100 }],
    }),
  );
  const r = await GET(req("county=Desoto&profile=5"));
  assert.equal(r.status, 200);
  assert.equal((await r.json()).county, "Desoto");
});
