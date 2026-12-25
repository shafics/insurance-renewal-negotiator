import {
  type Case,
  type Offer,
  schema,
  report,
  compare,
  labels,
  read,
  iso,
  shown,
  dollars,
  required,
  raw,
} from "./core.ts";
export function csv(rows: (string | number | null)[][]) {
  return rows
    .map((r) =>
      r
        .map((v) => {
          const s = String(v ?? "");
          return (
            '"' +
            (typeof v === "string" && /^[\s\u0000-\u001f]*[+=@-]/.test(s)
              ? "'"
              : "") +
            s.replaceAll('"', '""') +
            '"'
          );
        })
        .join(","),
    )
    .join("\r\n");
}
export function summary(t: Case) {
  return report(t).map(
    ({
      version,
      role,
      row,
      issues,
      household,
      projected,
      first,
      deductible,
      realized,
    }) => [
      version,
      role,
      row.main,
      row.companion,
      row.total,
      household,
      first,
      deductible,
      projected,
      realized,
      issues.join(" / "),
    ],
  );
}
export const sheet = (t: Case) =>
  csv([
    [
      "Version",
      "Role",
      "Primary annual cents",
      "Auto annual cents",
      "Household annual cents",
      "Renewal less version cents",
      "First year difference cents",
      "Hurricane deductible cents",
      "Matched projected cents",
      "Realized cents",
      "Review",
    ],
    ...summary(t),
  ]);
export function reminders(
  o: Offer,
  days: number[],
  now = new Date(),
  target?: string,
) {
  const when = target ?? (read(o, "deadline") || read(o, "end"));
  if (
    !days.length ||
    days.some((n) => !Number.isInteger(n) || n < 0 || n > 365)
  )
    throw Error("Invalid reminder offsets");
  if (!iso(when)) throw Error("Confirm a deadline or expiration date first.");
  const stamp = now.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const date = (n: number) =>
    new Date(Date.parse(when) - n * 86400000)
      .toISOString()
      .slice(0, 10)
      .replaceAll("-", "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DepthFirst//Insurance//EN",
    "CALSCALE:GREGORIAN",
    ...[...new Set(days)].flatMap((n) => [
      "BEGIN:VEVENT",
      "UID:" + o.id.slice(0, 36) + "-" + n + "@depthfirst.dev",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + date(n),
      "DTEND;VALUE=DATE:" + date(n - 1),
      "SUMMARY:Review insurance renewal (" + n + " days remaining)",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:PT9H",
      "DESCRIPTION:Review insurance renewal",
      "END:VALARM",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
export const namesES: Record<string, string> = {
  dwelling: "límite de vivienda",
  hurricane: "deducible por huracán",
  roof: "liquidación del techo",
  aop: "otros riesgos",
  water: "daños por agua",
  base: "base del deducible",
  form: "formulario",
  occupancy: "ocupación",
  conditions: "condiciones de suscripción",
  auto: "prima de auto",
  windcredit: "crédito por mitigación",
  liability: "responsabilidad civil",
  discounts: "descuentos",
  bundle: "paquete",
  exclusions: "exclusiones",
  valuation: "valoración de bienes",
  priorStorm: "huracanes anteriores",
  wind: "viento",
  vehicleRows: "cobertura por vehículo",
  usage: "uso y millaje",
  um: "conductor sin seguro",
  drivers: "conductores",
  vehicles: "vehículos",
  comp: "todo riesgo",
  collision: "colisión",
  excluded: "conductores excluidos",
  exposure: "bienes asegurados",
  bi: "lesiones corporales",
  pd: "daños materiales",
};
export function questionKeys(t: Case, o: Offer) {
  const r = compare(t, o);
  const keys = [...r.differences, ...r.unresolved];
  if (t.bundled) keys.push("auto");
  if (t.product === "Home" && t.state === "FL")
    keys.push("windcredit", "hurricane", "roof");
  if (t.product === "Auto") keys.push("vehicleRows", "um", "telematics");
  return [...new Set([...keys, "premium", "discounts", "conditions"])];
}
export function requestText(t: Case, o: Offer, es: boolean, follow: boolean) {
  const base = t.offers.find((x) => x.role === "Renewal");
  const ks = questionKeys(t, o).filter(
    (k) =>
      t.log.filter((l) => l.offer === o.id && l.key === k).at(-1)?.status !==
      "Confirmed in writing",
  );
  const lines = ks
    .filter((k) => k !== "premium")
    .map((k) => {
      const a = base ? read(base, k) : "",
        b = read(o, k);
      const safe = (v: string) => (/^[\d$.,% /-]{1,25}$/.test(v) ? v : "");
      return (
        "• " +
        (es ? namesES[k] || labels[k] : labels[k]) +
        (safe(a) && safe(b) && a !== b ? ` (${safe(a)} → ${safe(b)})` : "")
      );
    });
  return [
    es ? "Hola," : "Hello,",
    "",
    es
      ? follow
        ? "Gracias por su respuesta. Quedan estos puntos por aclarar."
        : o.role === "Renewal"
          ? "Estoy revisando mi renovación. ¿Podrían revisar los datos y confirmar los descuentos documentados?"
          : "¿Pueden cotizar las mismas condiciones que mi renovación y explicar las diferencias?"
      : follow
        ? "Thanks for the update. Could you clarify these remaining points?"
        : o.role === "Renewal"
          ? "I’m reviewing my renewal. Please check my rating information and any documented discounts."
          : "Could you price the same terms as my renewal and explain any differences?",
    ...lines,
    "",
    es
      ? "Por favor envíen una propuesta por escrito con la prima del período completo, cargos, pagos, descuentos del paquete y condiciones pendientes. Indiquen qué documentos necesitan. Gracias."
      : "Please send revised written terms with the full-term premium, fees, installment schedule, bundle impact and any outstanding conditions. Which documents do you need? Thank you.",
  ].join("\n");
}
const enc = new TextEncoder();
const b64 = (a: Uint8Array) => {
  let out = "";
  for (let i = 0; i < a.length; i += 16000)
    out += String.fromCharCode(...a.slice(i, i + 16000));
  return btoa(out);
};
const un64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function derive(pass: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(pass),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function backup(t: Case, pass: string) {
  if (pass.length < 12)
    throw Error("Use a passphrase with at least 12 characters.");
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await derive(pass, salt),
    enc.encode(JSON.stringify(schema.parse(t))),
  );
  return JSON.stringify({
    version: 1,
    salt: b64(salt),
    iv: b64(iv),
    data: b64(new Uint8Array(data)),
  });
}
export async function restore(s: string, pass: string): Promise<Case> {
  if (s.length > 12000000) throw Error();
  const o = JSON.parse(s);
  if (o.version !== 1 || o.salt.length !== 24 || o.iv.length !== 16)
    throw Error();
  const raw = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: un64(o.iv) },
    await derive(pass, un64(o.salt)),
    un64(o.data),
  );
  return schema.parse(JSON.parse(new TextDecoder().decode(raw)));
}
export async function createPDF(t: Case) {
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create(),
    font = await doc.embedFont(StandardFonts.Helvetica),
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  let page = doc.addPage([612, 792]),
    y = 742;
  function print(text: string, b = false, size = 10) {
    const clean = text.replaceAll("—", "-").replace(/[^\x20-\x7E]/g, " ");
    const face = b ? bold : font;
    if (y < 48) {
      page = doc.addPage([612, 792]);
      y = 742;
    }
    page.drawText(clean, {
      font: face,
      size,
      x: 40,
      y,
      color: b ? rgb(0.05, 0.16, 0.29) : rgb(0.2, 0.29, 0.39),
    });
    y -= size + 8;
  }
  print("DEPTHFIRST   /   INSURANCE RENEWAL", true, 11);
  print("Household comparison", true, 24);
  print(
    t.demo ? "FICTIONAL EXAMPLE   /   USD" : "REDACTED SUMMARY   /   USD",
    true,
  );
  print(
    "Annual projections assume unchanged prices. Positive differences cost less than renewal.",
  );
  print(
    "Confirm exclusions, eligibility, payment terms and dates with a licensed agent.",
  );
  for (const r of report(t)) {
    print(
      `V${r.version}   ${r.role}    |    ${dollars(r.row.total)} per year    |    Difference ${dollars(r.household)}`,
      true,
    );
    print(
      `Primary ${dollars(r.row.main)}   /   Companion ${dollars(r.row.companion)}   /   Other ${dollars(r.row.other)}   /   First-year cost ${dollars(r.row.first)}`,
    );
    print(
      (
        r.issues.join(", ") ||
        (r.role === "Previous"
          ? "Historical"
          : r.role === "Renewal"
            ? "Baseline"
            : "Matched on reviewed fields")
      ).slice(0, 93),
    );
  }
  print(
    "Review all unresolved fields. This comparison is for recordkeeping only.",
    true,
  );
  page = doc.addPage([612, 792]);
  y = 742;
  print("Evidence index", true, 20);
  print(
    "Document text, personal identifiers and message history omitted. Check the originals.",
  );
  t.offers.forEach((o, i) => {
    print(`V${i + 1}   ${o.role}`, true, 12);
    for (const k of new Set([...required(t), ...Object.keys(o.fields)])) {
      const f = o.fields[k];
      print(
        `${labels[k]}    /    ${f ? f.method + (f.page ? " p. " + f.page : "") + "   " + f.state + (f.confirmed ? " (reviewed)" : " (check)") : "Unknown"}`,
      );
    }
  });
  return doc.save();
}
