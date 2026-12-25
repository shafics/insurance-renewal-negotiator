import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { PDFDocument } from "pdf-lib";
import fs from "node:fs";
const tap = (p, name) =>
  p.getByRole("button", { name, exact: true }).click({ timeout: 5000 });
const open = async (p, width = 1440) => {
  await p.setViewportSize({ width, height: 960 });
  await p.goto("/skills/insurance");
  await expect(p.getByRole("heading", { level: 1 })).toContainText(
    "Insurance Renewal",
  );
};
const download = async (p, name) => {
  const [d] = await Promise.all([p.waitForEvent("download"), tap(p, name)]);
  return fs.readFileSync(await d.path(), "utf8");
};
test("guided reversal, switch, invalidate stale confirmations and commit", async ({
  page: p,
}) => {
  await open(p);
  await tap(p, "30-second tour");
  await tap(p, "Next step");
  await tap(p, "Next step");
  await tap(p, "Try switching costs");
  await p.getByLabel("Cancellation charge").fill("320");
  await p.getByLabel("Overlapping coverage cost").fill("60");
  await p.getByLabel("Confirmed switching refund").fill("20");
  await p.getByLabel("Annual bundle loss outside premiums").fill("50");
  await expect(p.locator(".task")).toContainText("$210 more");
  await expect(p.locator(".task")).toContainText("29 months");
  await tap(p, "Review these costs");
  await expect(p.getByLabel(/I have verified the written/)).not.toBeChecked();
  await tap(p, "Save version");
  await expect(
    p.getByRole("button", { name: /Revised renewal Review needed/ }),
  ).toBeVisible();
  await expect(p.locator(".compare")).toContainText("$210 more");
});
test("explicit rate lookup, alphabetic shortlist and private quote draft", async ({
  page: p,
}) => {
  const calls = [];
  await p.route("**/market?*", async (r) => {
    calls.push([
      r.request().method(),
      new URL(r.request().url()).search,
      r.request().postData(),
    ]);
    await r.fulfill({
      json: {
        county: "Sarasota",
        profile: "6",
        asOf: "2026-12-24T10:20:00Z",
        rows: [
          { name: "ZEN", sample: 2500 },
          { name: "ALPHA", sample: 2000 },
        ],
      },
    });
  });
  await open(p);
  await tap(p, "Savings");
  expect(calls).toHaveLength(0);
  await tap(p, "Check live rates");
  await expect(p.locator(".task")).toContainText("$2,250");
  expect(calls).toEqual([["GET", "?county=Sarasota&profile=6", null]]);
  await p.getByRole("checkbox", { name: /ALPHA/ }).check();
  await expect(p.getByLabel("Editable draft")).toHaveValue(/Hello ALPHA/);
  await expect(p.getByLabel("Editable draft")).not.toHaveValue(/2,250|2250/);
  await p.getByLabel("Florida county").selectOption("Manatee");
  await expect(p.locator(".carrierList")).toHaveCount(0);
  await expect(p.getByLabel("Editable draft")).not.toHaveValue(/ALPHA/);
});
test("rate outage labels saved Sarasota data and never transfers it to another county", async ({
  page: p,
}) => {
  await open(p, 390);
  await p.route("**/market?*", (r) => r.abort());
  await tap(p, "Live Florida rates");
  await tap(p, "Check live rates");
  await expect(p.locator(".task")).toContainText("saved Sarasota sample");
  await expect(p.locator(".carrierList")).toBeVisible();
  await p.getByLabel("Florida county").selectOption("Orange");
  await tap(p, "Check live rates");
  await expect(p.locator(".task")).toContainText("No substitute county");
  await expect(p.locator(".carrierList")).toHaveCount(0);
});
test("mitigation questions and negotiation practice work without market requests", async ({
  page: p,
}) => {
  await open(p);
  let calls = 0;
  await p.route("**/market?*", (r) => {
    calls++;
    return r.abort();
  });
  await tap(p, "Check discounts");
  await expect(p.locator(".wind")).toContainText("$25,000");
  await expect(p.getByLabel("Editable draft")).toHaveValue(/wind mitigation/);
  await p.getByRole("checkbox", { name: /Wind mitigation/ }).uncheck();
  await expect(p.getByLabel("Editable draft")).not.toHaveValue(
    /wind mitigation/,
  );
  await tap(p, "Practice");
  for (const [i, j] of [1, 0, 2].entries()) {
    await p.locator(".answer").nth(j).click();
    await tap(p, i === 2 ? "See results" : "Next reply");
  }
  await expect(p.locator(".task")).toContainText("3 of 3");
  expect(calls).toBe(0);
});
test("calendar offsets, private outcome tracking, deduplication and anonymous export", async ({
  page: p,
}) => {
  await open(p, 390);
  await tap(p, "Savings");
  await tap(p, "Reminders");
  await p.getByLabel("Target date").fill("2035-10-01");
  const cal = await download(p, "Save calendar reminders");
  expect(cal.match(/BEGIN:VEVENT/g)).toHaveLength(3);
  expect(cal).toContain("20350916");
  expect(cal).not.toContain("Sarasota");
  await tap(p, "Payments");
  await expect(p.getByLabel("Actual paid")).toHaveCount(0);
  await p.getByLabel(/I want to track/).check();
  const fill = async () => {
    for (const [k, v] of Object.entries({
      "Period start": "2025-01-01",
      "Period end": "2025-01-31",
      "Documented baseline": "1300",
      "Actual paid": "1176",
    }))
      await p.getByLabel(k).fill(v);
    await p.getByLabel(/I checked the same/).check();
  };
  await fill();
  await tap(p, "Record payment");
  await expect(p.locator(".metrics")).toContainText("$124 less");
  await fill();
  await expect(p.getByRole("alert")).toContainText("overlaps");
  await tap(p, "Preview anonymous summary");
  const text = await download(p, "Save anonymous summary");
  expect(text).toContain("under $200 less");
  expect(text).not.toMatch(/1,176|124|2025|Sarasota/);
  await tap(p, "Remove");
  await expect(p.locator(".ledgerLine")).toHaveCount(0);
  expect(
    await p.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});
test("PDF with multiple columns and a signed amount demands human review", async ({
  page: p,
}) => {
  await open(p);
  await tap(p, "Enter manually");
  await tap(p, "Continue to renewal");
  await expect(p.getByText("Offline reader ready")).toBeVisible();
  const pdf = await PDFDocument.create(),
    page = pdf.addPage([612, 792]);
  for (const [text, x, y] of [
    ["Term premium: -$150", 40, 750],
    ["Coverage A", 40, 675],
    ["Coverage B", 310, 675],
    ["$500,000", 40, 640],
    ["$50,000", 310, 640],
  ])
    page.drawText(text, { x, y, size: 14 });
  await p.getByLabel("Choose a document").setInputFiles({
    name: "columns.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await pdf.save()),
  });
  await expect(p.getByLabel("Term premium", { exact: true })).toHaveValue(
    "-$150",
  );
  await expect(p.getByLabel("Term premium status")).toHaveValue("Conflicting");
  await expect(p.getByLabel("Dwelling limit", { exact: true })).toHaveValue(
    "500000",
  );
  await expect(p.getByLabel("Other structures", { exact: true })).toHaveValue(
    "50000",
  );
});
test("all six planning views fit narrow screens and the market panel passes axe", async ({
  page: p,
  browserName,
}) => {
  await open(p, 360);
  await tap(p, "Savings");
  const a = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(a.violations.map((x) => x.id)).toEqual([]);
  for (const name of [
    "Market rates",
    "Discounts",
    "Switching costs",
    "Practice",
    "Reminders",
    "Payments",
  ]) {
    await tap(p, name);
    expect(
      await p.evaluate(() => document.body.scrollWidth),
      name,
    ).toBeLessThanOrEqual(360);
  }
  if (process.env.SCREEN && browserName === "chromium") {
    await p.setViewportSize({ width: 1440, height: 970 });
    await tap(p, "Discounts");
    await p.screenshot({ path: "work/savings.png" });
  }
});
