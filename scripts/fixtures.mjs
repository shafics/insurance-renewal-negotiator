import fs from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
export async function corpus() {
  fs.mkdirSync("work", { recursive: true });
  const cases = [];
  for (let i = 0; i < 32; i++) {
    const scan = i >= 20,
      spanish = i === 18 || i === 29,
      held = i % 5 === 4,
      layout = i % 4;
    const expected = {
      premium: String(4111 + 13 * i),
      dwelling: String(404000 + 1000 * i),
      hurricane: i % 2 ? "5%" : "2%",
      start: "2027-03-01",
      end: "2028-03-01",
    };
    const labels = spanish
      ? [
          "Prima total",
          "Vivienda",
          "Deducible de huracán",
          "Fecha de inicio",
          "Fecha de vencimiento",
        ]
      : held
        ? [
            "Annual premium",
            "Coverage A",
            "Hurricane deductible",
            "Effective",
            "Expires",
          ]
        : [
            "Term premium",
            "Dwelling limit",
            "Hurricane deductible",
            "Effective date",
            "Expiration date",
          ];
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(
      layout === 1 ? StandardFonts.Courier : StandardFonts.Helvetica,
    );
    const lines = labels.map(
      (l, j) =>
        l +
        (held ? "  |  " : layout === 1 ? " = " : ": ") +
        (j < 2
          ? "$" + Number(Object.values(expected)[j]).toLocaleString("en-US")
          : Object.values(expected)[j]),
    );
    if (layout === 2) lines.reverse();
    const pages = layout === 3 ? [lines.slice(0, 2), lines.slice(2)] : [lines];
    let png;
    for (let j = 0; j < pages.length; j++) {
      const page = pdf.addPage([600, 400]);
      const contents = ["SYNTHETIC     /     EXAMPLE " + (i + 1), ...pages[j]];
      if (scan) {
        const c = createCanvas(1200, 800),
          g = c.getContext("2d");
        g.fillStyle = held ? "#eeeae5" : "white";
        g.fillRect(0, 0, c.width, c.height);
        g.fillStyle = "#152442";
        g.font = "36px sans-serif";
        if (i % 2) g.rotate(0.004);
        contents.forEach((s, n) => g.fillText(s, 70, 90 + n * 97));
        png = c.toBuffer("image/png");
        page.drawImage(await pdf.embedPng(png), {
          x: 0,
          y: 0,
          width: 600,
          height: 400,
        });
      } else
        contents.forEach((s, n) =>
          page.drawText(s, {
            x: 32 + layout * 4,
            y: 350 - n * 46,
            size: 16,
            font,
            color: rgb(0.1, 0.2, 0.3),
          }),
        );
    }
    const path = "work/check" + i + ".pdf";
    fs.writeFileSync(path, await pdf.save());
    if (i === 20) fs.writeFileSync("work/test.png", png);
    cases.push({
      path,
      expected,
      scan,
      held,
      spanish,
      pages: pages.map((p) =>
        p.map(
          (l) =>
            Object.keys(expected)[labels.findIndex((s) => l.startsWith(s))],
        ),
      ),
    });
  }
  return cases;
}
if (process.argv[1].endsWith("fixtures.mjs")) await corpus();
