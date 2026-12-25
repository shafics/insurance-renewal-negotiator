import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import fs from "node:fs";
const url = "/skills/insurance",
  btn = (p, name) => p.getByRole("button", { name, exact: true });
const tap = (p, n) => btn(p, n).click({ timeout: 4000 });
const open = async (p) => {
  p.on("console", (msg) => {
    if (msg.type() === "error" || msg.type() === "warning")
      console.log(msg.text().slice(0, 340));
  });
  p.on("pageerror", (e) => console.error(e.message.slice(0, 180)));
  await p.goto(url);
  await expect(p.locator("h1")).toBeVisible();
};
const start = async (p) => {
  await open(p);
  await tap(p, "Review my renewal");
  await tap(p, "Continue to renewal");
  await expect(p.getByText("Offline reader ready")).toBeVisible();
};
for (const width of [360, 390, 768, 1440])
  test("layout " + width, async ({ page: p, browserName }) => {
    await p.setViewportSize({ width, height: 960 });
    await open(p);
    await p.evaluate(() => document.fonts.ready);
    if (process.env.SCREEN && browserName === "chromium")
      await p.screenshot({ path: "work/overview-" + width + ".png" });
    await expect(p.locator(".insight")).toContainText("$30 more");
    for (const tab of ["Comparison", "Documents", "Ask & track"]) {
      await tap(p, tab);
      expect(
        await p.evaluate(() => document.body.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });
test("real text document, evidence, correction, undo, export and restore", async ({
  page: p,
}) => {
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await start(p);
  const requests = [];
  p.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url());
  });
  await p.route(/^https?:/, (r) => r.abort("internetdisconnected"));
  await p
    .getByLabel("Choose a document")
    .setInputFiles("dist/sample-policy.pdf");
  await expect(p.getByRole("status")).toContainText("fields found", {
    timeout: 11000,
  });
  await expect(p.getByLabel("Term premium", { exact: true })).toHaveValue(
    "4950",
  );
  await expect(p.locator(".proof")).toContainText("page 1");
  await p.getByLabel("Term premium", { exact: true }).fill("5100");
  await tap(p, "Undo");
  await expect(p.getByLabel("Term premium", { exact: true })).toHaveValue(
    "4950",
  );
  await tap(p, "Save version");
  await expect(p.locator(".board")).toContainText("Review needed");
  await tap(p, "Export");
  const dialog = p.getByRole("dialog");
  await p
    .getByLabel("Passphrase", { exact: false })
    .fill("Example-local-secret");
  const [d] = await Promise.all([
    p.waitForEvent("download"),
    tap(p, "Save encrypted case"),
  ]);
  const path = await d.path();
  expect(fs.readFileSync(path, "utf8")).not.toContain("premium");
  await p.getByLabel("Passphrase", { exact: false }).fill("different password");
  await p.getByLabel("Restore encrypted case").setInputFiles(path);
  await expect(dialog.getByRole("status")).toContainText("Could not");
  await p
    .getByLabel("Passphrase", { exact: false })
    .fill("Example-local-secret");
  p.on("dialog", (d) => d.accept());
  await p.getByLabel("Restore encrypted case").setInputFiles(path);
  await expect(dialog).not.toBeVisible();
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
  expect(
    await p.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});
test("OCR on an offline scan", async ({ page: p }) => {
  await start(p);
  await p.route(/^https?:/, (r) => r.abort("internetdisconnected"));
  await p.getByLabel("Choose a document").setInputFiles("work/check20.pdf");
  await expect(p.getByText(/fields found/)).toBeVisible({ timeout: 25000 });
  await expect(p.locator(".proof")).toContainText("OCR");
  await expect(p.getByLabel("Term premium", { exact: true })).toHaveValue(
    "4371",
  );
});
test("manual quote, draft and revised history", async ({ page: p }) => {
  await start(p);
  for (const [label, value] of Object.entries({
    "Term premium": "4000",
    "Term months": "12",
    "Effective date": "2027-03-01",
    "Expiration date": "2028-03-01",
  }))
    await p.getByLabel(label, { exact: true }).fill(value);
  await tap(p, "Save version");
  await expect(p.locator(".insight")).toContainText("$4,000");
  await tap(p, "Draft questions");
  await p.getByLabel("Draft language").selectOption("es");
  await expect(p.getByLabel("Editable request")).toHaveValue(/Hola/);
  await p.getByLabel("Reply or note").fill("Please verify the roof terms.");
  await tap(p, "Record update");
  await expect(p.locator(".note")).toContainText("roof terms");
  await tap(p, "Add a revised quote");
  await expect(p.getByLabel("Term premium", { exact: true })).toHaveValue(
    "4000",
  );
  await tap(p, "Save version");
  await tap(p, "Documents");
  await expect(p.locator(".version")).toHaveCount(2);
});
test("accessible overview", async ({ page: p }) => {
  await open(p);
  const a = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(a.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
    [],
  );
});

test("exports, reminder and keyboard toolkit", async ({ page: p }) => {
  await open(p);
  await tap(p, "Export");
  const get = async (name) => {
    const [file] = await Promise.all([
      p.waitForEvent("download"),
      tap(p, name),
    ]);
    return fs.readFileSync(await file.path());
  };
  expect((await get("Download PDF")).subarray(0, 4).toString()).toBe("%PDF");
  expect((await get("Download CSV")).toString()).toContain("-3000");
  await p.getByText("Calendar reminders").click();
  expect((await get("Download ICS")).toString()).toContain("BEGIN:VEVENT");
  await p.keyboard.press("Escape");
  await btn(p, "Toolkit").focus();
  await p.keyboard.press("Enter");
  await expect(p.getByRole("link", { name: "Agent skill" })).toBeVisible();
  const [file] = await Promise.all([
    p.waitForEvent("download"),
    p.getByRole("link", { name: "Agent skill" }).click(),
  ]);
  expect(
    fs
      .readFileSync(await file.path())
      .subarray(0, 2)
      .toString(),
  ).toBe("PK");
  await p.keyboard.press("Escape");
  await expect(btn(p, "Toolkit")).toBeFocused();
});
test("image, invalid file, duplicate, cancel and no external calls", async ({
  page: p,
}) => {
  await start(p);
  const calls = [];
  await p.route(/^https?:/, (r) => {
    calls.push(r.request().url());
    return r.abort();
  });
  const input = p.getByLabel("Choose a document");
  await input.setInputFiles({
    name: "test.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("bogus"),
  });
  await expect(p.getByRole("alert")).toContainText("PDF");
  await input.setInputFiles("work/test.png");
  await tap(p, "Cancel import");
  await expect(p.getByRole("alert")).toContainText("canceled");
  await input.setInputFiles("work/test.png");
  await expect(p.getByText("5 fields found", { exact: false })).toBeVisible({
    timeout: 16000,
  });
  await input.setInputFiles("work/test.png");
  await expect(p.getByText(/Source reattached/)).toBeVisible({
    timeout: 16000,
  });
  expect(calls).toEqual([]);
});
test("small auto case, mismatched deductible and reset", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 880 });
  await open(p);
  await p.getByRole("button", { name: /Outside quote/ }).click();
  await expect(p.locator(".compare")).toContainText("Hurricane deductible");
  await tap(p, "Enter manually");
  await p.getByLabel("Policy type").selectOption("Auto");
  await tap(p, "Continue to renewal");
  await p.getByText("Drivers and vehicles", { exact: false }).first().click();
  await p
    .getByLabel("Vehicle aliases", { exact: true })
    .fill("Two vehicles A and B");
  await p
    .getByLabel("Each vehicle and its terms", { exact: true })
    .fill("A $500 / $500, B $1000 / $500");
  await expect(
    p.getByLabel("Each vehicle and its terms", { exact: true }),
  ).toHaveValue(/B \$1000/);
  await tap(p, "Save version");
  p.on("dialog", (d) => d.accept());
  await tap(p, "Clear case");
  await expect(btn(p, "Add renewal")).toBeVisible();
});
