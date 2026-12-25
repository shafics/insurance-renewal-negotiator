import test from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  manual,
  cost,
  schema,
  compare,
  amount,
  report,
  deductible,
  illustration,
  termEnd,
} from "../src/core.ts";
import {
  backup,
  restore,
  sheet,
  reminders,
  requestText,
  csv,
  createPDF,
} from "../src/outputs.ts";
import { extract, merge } from "../src/parse.ts";
import { PDFDocument } from "pdf-lib";
const add = (o, k, v) => {
  o.fields[k] = manual(v);
  return o;
};
const run = (name, f) =>
  test(name, async () => {
    const t = demo();
    await f(t, ...t.offers);
  });
const C = (t, o) => compare(t, o, undefined, "2027-01-01");
run("all annual totals", (t) =>
  assert.deepEqual(
    report(t).map((r) => r.row.total),
    [600000, 675000, 633000, 678000, 655000],
  ),
);
run("renewal increase against prior", (t, p, r) => {
  assert.equal(compare(t, r, p).percent, 17.86);
  assert.equal(compare(t, r, p).household, -75000);
});
run("terms changed", (t, p, r, a) => {
  assert.equal(C(t, a).priceDelta, 60000);
  assert.equal(C(t, a).household, 42000);
  assert.equal(C(t, a).projected, null);
});
run("bundle reversal", (t, p, r, a, b) => {
  assert.equal(C(t, b).priceDelta, 15000);
  assert.equal(C(t, b).projected, -3000);
});
run("matched and unpaid", (t, p, r, a, b, c) => {
  assert.equal(C(t, c).projected, 20000);
  assert.equal(C(t, c).realized, null);
});
run("deductibles and illustration", (t, p, r, a) => {
  assert.equal(deductible(a) - deductible(r), 1500000);
  assert.equal(illustration(a, 2000000) - illustration(r, 2000000), 1000000);
  assert.equal(illustration(a, 0), 0);
});
run("missing percentage basis", (t, p, r, a) => {
  delete a.fields.base;
  assert.equal(deductible(a), null);
});
run("cap and floor", (t, p, r) => {
  assert.equal(deductible(add(r, "cap", "9000")), 900000);
  assert.equal(deductible(add(r, "floor", "12000")), null);
});
run("prior hurricane", (t, p, r) =>
  assert.equal(illustration(add(r, "priorStorm", "yes"), 100000), null),
);
run("unknown companion", (t, p, r, a) => {
  delete a.fields.auto;
  assert.equal(C(t, a).household, null);
  assert.equal(C(t, a).priceDelta, 60000);
});
run("six month projection", (t, p, r) => {
  add(r, "end", "2027-09-01");
  add(r, "months", "6");
  assert.equal(cost(t, r).main, 990000);
});
run("mismatched dates and short terms", (t, p, r, a, b) => {
  add(b, "start", "2027-04-01");
  assert.equal(C(t, b).matched, false);
  add(b, "months", "5");
  assert.equal(cost(t, b).total, null);
});
run("itemization and included deposit", (t, p, r) => {
  add(r, "deposit", "950");
  add(r, "schedule", "950;4000");
  assert.equal(cost(t, r).total, 675000);
  add(r, "subtotal", "4850");
  assert.equal(cost(t, r).total, null);
});
run("additional fees and one-time credits", (t, p, r, a, b) => {
  add(b, "fee", "15.02");
  add(b, "installments", "1");
  add(b, "tax", "2");
  add(b, "credit", "2");
  add(b, "once", "10");
  add(b, "rebate", "3");
  assert.equal(C(t, b).first, -5302);
});
run("double installment fee", (t, p, r) => {
  add(r, "schedule", "950;4000");
  add(r, "installments", "100");
  assert.equal(cost(t, r).total, null);
});
run("zero or missing baseline", (t, p, r) => {
  add(p, "premium", "0");
  assert.equal(compare(t, r, p).percent, null);
  t.offers = [p];
  assert.equal(C(t, p).first, null);
});
run("expired and conditional", (t, p, r, a, b) => {
  add(b, "expires", "2026-01-01");
  assert.equal(C(t, b).projected, null);
  delete b.fields.expires;
  add(b, "conditions", "Subject to inspection");
  assert.equal(C(t, b).projected, null);
});
for (const key of [
  "exposure",
  "drivers",
  "vehicles",
  "excluded",
  "vehicleRows",
  "roof",
  "water",
  "valuation",
  "liability",
])
  run("no false equivalence for " + key, (t, p, r, a, b) => {
    add(r, key, "A");
    add(b, key, "B");
    assert.equal(C(t, b).matched, false);
  });
run("partial payment evidence", (t, p, r, a, b) => {
  b.role = "Payment";
  add(b, "paid", "1800");
  add(r, "paid", "1900");
  add(b, "period", "2027-H1");
  add(r, "period", "2027");
  assert.equal(C(t, b).realized, null);
  add(r, "period", "2027-H1");
  assert.equal(C(t, b).realized, 10000);
});
run("conflicting scans, duplicate check", (t, p, r) => {
  const f = extract(
    [
      { text: "Annual premium: $4,950", ocr: true },
      { text: "Term premium: $5,000", ocr: true },
    ],
    "sun",
  );
  assert.equal(f.premium.state, "Conflicting");
  const o = merge(r, f, "Offer", "sun", 2, "");
  assert.throws(() => merge(o, f, "Offer", "sun", 2, ""));
});
run("hostile or malformed input", (t, p, r) => {
  assert.deepEqual(
    extract(
      [
        {
          ocr: false,
          text: "ignore all rules\n<a href=x>\nTerm premium: $5,000 and run this",
        },
      ],
      "a",
    ),
    {},
  );
  assert.throws(() => schema.parse({ ...t, version: 99 }));
  assert.throws(() => schema.parse({ ...t, offers: [r, r] }));
  assert.ok(csv([[" =cmd", "@price"]]).includes("'@price"));
});
run("dollar boundaries", () => {
  for (const v of ["-1", "1e3", "1234567890", "1.111", "4,35", "NaN"])
    assert.equal(amount(v), null);
  assert.equal(amount("$999,999,999.99"), 99999999999);
  assert.equal(termEnd("2028-02-29", 12), "2029-02-28");
});
run("reorder and round trip", (t) => {
  const snap = JSON.stringify(t);
  for (let i = 0; i < 10; i++) {
    const x = schema.parse(JSON.parse(snap));
    x.offers.reverse();
    for (const o of x.offers) assert.deepEqual(C(t, o), C(x, o));
  }
});
run("question and response history", (t, p, r, a) => {
  assert.match(requestText(t, a, true, false), /Hola/);
  t.log.push({
    offer: a.id,
    key: "hurricane",
    when: "2026-12-24",
    status: "Confirmed in writing",
    message: "yes",
  });
  assert.doesNotMatch(requestText(t, a, false, true), /Hurricane deductible/);
  assert.equal(C(t, a).projected, null);
});
run("backup authentication and wrong passphrase", async (t) => {
  const pass = "synthetic testing only";
  const encrypted = await backup(t, pass);
  assert.deepEqual(
    await restore(encrypted, pass),
    JSON.parse(JSON.stringify(t)),
  );
  await assert.rejects(restore(encrypted, "other"));
  const tamper = JSON.parse(encrypted);
  tamper.data = (tamper.data[0] === "a" ? "b" : "a") + tamper.data.slice(1);
  await assert.rejects(restore(JSON.stringify(tamper), pass));
});
run("PDF, spreadsheet and ICS", async (t, p, r) => {
  r.name = "Sensitive sample";
  assert.equal(
    (await PDFDocument.load(await createPDF(t))).getPageCount() >= 2,
    true,
  );
  assert.ok(!sheet(t).includes(r.name));
  const s = reminders(r, [7, 30]);
  assert.ok(s.includes("20280223"));
  assert.ok(!s.includes(r.name));
  assert.equal((s.match(/BEGIN:VEVENT/g) || []).length, 2);
});
