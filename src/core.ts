import { z } from "zod";
z.config({ jitless: true });
export const labels: Record<string, string> = {
  premium: "Term premium",
  months: "Term months",
  start: "Effective date",
  end: "Expiration date",
  expires: "Quote valid through",
  exposure: "Exposure alias",
  conditions: "Underwriting conditions",
  discounts: "Discounts and conditions",
  exclusions: "Exclusions and endorsements",
  form: "Policy form",
  bundle: "Bundle requirements",
  tax: "Additional taxes and surcharges",
  fee: "Additional agency / policy fee",
  installments: "Additional installment fees",
  credit: "Verified extra credit",
  cancellation: "Cancellation charge",
  overlap: "Overlapping coverage cost",
  refund: "Confirmed switching refund",
  lostBundle: "Annual bundle loss outside premiums",
  once: "One-time cost",
  rebate: "One-time credit",
  schedule: "Installment amounts",
  subtotal: "Itemized premium sum",
  deposit: "Deposit included",
  related: "Other annual household cost",
  auto: "Companion auto per 6 months",
  paid: "Documented payment",
  period: "Elapsed payment period",
  deadline: "Response deadline",
  dwelling: "Dwelling limit",
  base: "Hurricane deductible basis",
  hurricane: "Hurricane deductible",
  floor: "Hurricane minimum",
  cap: "Hurricane maximum",
  priorStorm: "Prior hurricane this year",
  wind: "Wind or hail",
  named: "Named storm",
  aop: "All other perils",
  roof: "Roof settlement",
  roofAge: "Roof age",
  roofDed: "Roof deductible",
  valuation: "Contents settlement",
  occupancy: "Occupancy",
  other: "Other structures",
  contents: "Personal property",
  ale: "Living expense limit",
  duration: "Living expense duration",
  liability: "Personal liability",
  medical: "Medical payments",
  extended: "Extended replacement",
  water: "Water damage limit",
  waterDed: "Water deductible",
  backup: "Water backup",
  mold: "Mold",
  sink: "Sinkhole",
  flood: "Flood policy / deductible",
  ordinance: "Ordinance or law",
  screen: "Screen enclosure",
  solar: "Solar panels",
  equipment: "Equipment",
  match: "Matching restrictions",
  cosmetic: "Cosmetic damage",
  lender: "Lender and escrow requirements",
  inspection: "Wind inspection date",
  version: "Wind form version",
  deck: "Deck attachment",
  geometry: "Roof geometry",
  opening: "Opening protection",
  changes: "Material changes / inaccuracies",
  windcredit: "Wind credit listed",
  four: "Four-point inspection",
  drivers: "Driver group",
  vehicles: "Vehicle aliases",
  usage: "Use and mileage",
  bi: "Bodily injury",
  pd: "Property damage",
  combined: "Combined single limit",
  pip: "Personal injury protection",
  um: "UM / UIM and stacking",
  comp: "Comprehensive deductible",
  collision: "Collision deductible",
  glass: "Glass",
  oem: "OEM parts",
  rental: "Rental amount and duration",
  towing: "Towing",
  gap: "GAP",
  newCar: "New car replacement",
  rideshare: "Rideshare",
  telematics: "Telematics and autopay",
  excluded: "Excluded drivers",
  vehicleRows: "Each vehicle and its terms",
  additional: "Other required terms",
};
export const basic =
    "premium months start end exposure form conditions exclusions discounts bundle expires deadline".split(
      " ",
    ),
  costFields =
    "auto related fee tax installments credit once rebate cancellation overlap refund lostBundle subtotal schedule deposit paid period".split(
      " ",
    ),
  home =
    "occupancy dwelling base hurricane floor cap priorStorm aop wind named roof roofAge roofDed valuation other contents ale duration liability medical extended water waterDed backup mold sink flood ordinance screen solar equipment match cosmetic lender".split(
      " ",
    ),
  mitigation =
    "inspection version deck geometry opening changes windcredit four".split(
      " ",
    ),
  car =
    "drivers vehicles usage bi pd combined pip medical um comp collision glass oem rental towing gap newCar rideshare telematics excluded vehicleRows".split(
      " ",
    );
export const products = [
  "Home",
  "Auto",
  "Condo",
  "Renters",
  "Landlord",
  "Flood",
  "Umbrella",
] as const;
export const roles = [
  "Previous",
  "Renewal",
  "Alternative",
  "Revision",
  "Issued",
  "Payment",
] as const;
export const states = [
  "Open",
  "Asked",
  "Answered",
  "Contradicted",
  "Confirmed in writing",
  "Unresolved",
] as const;
export const termStates = [
  "Present",
  "Unknown",
  "Unreadable",
  "Conflicting",
  "Explicitly absent",
  "Not applicable",
] as const;
const id = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,65}$/)
  .refine((v) => !Object.hasOwn(Object.prototype, v));
const txt = z.string().max(400);
const field = z.object({
  value: txt,
  state: z.enum(termStates),
  confirmed: z.boolean(),
  method: z.enum(["Manual", "Text", "OCR", "Example"]),
  page: z.number().int().positive().max(100).optional(),
  excerpt: txt.optional(),
  raw: txt.optional(),
  history: z.array(txt).max(100).optional(),
  doc: id.optional(),
});
export const offerSchema = z.object({
  id,
  name: z.string().trim().min(1).max(50),
  role: z.enum(roles),
  parent: id.optional(),
  fields: z.record(
    z.string().refine((k) => Object.hasOwn(labels, k)),
    field,
  ),
  docs: z
    .array(
      z.object({
        hash: id,
        kind: txt,
        added: txt,
        issued: txt,
        pages: z.number().positive().max(100),
      }),
    )
    .max(15),
  reviewed: z.boolean(),
  written: z.boolean(),
  notes: txt,
});
function isoDate(s: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
export const schema = z
  .object({
    version: z.literal(1),
    title: z.string().trim().min(1).max(60),
    product: z.enum(products),
    state: z.string().regex(/^[A-Z]{2}$/),
    demo: z.boolean(),
    bundled: z.boolean(),
    match: z.array(z.string().refine((k) => Object.hasOwn(labels, k))).max(100),
    offers: z.array(offerSchema).max(60),
    outcomes: z
      .array(
        z.object({
          from: z.string().refine(isoDate),
          to: z.string().refine(isoDate),
          before: z.number().int().min(0).max(99999999999),
          after: z.number().int().min(0).max(99999999999),
          attested: z.literal(true),
        }),
      )
      .max(100)
      .optional(),
    log: z
      .array(
        z.object({
          offer: id,
          key: txt,
          when: txt,
          message: z.string().max(3000),
          status: z.enum(states),
        }),
      )
      .max(500),
  })
  .superRefine((t, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const outcomes = t.outcomes ?? [];
    if (
      outcomes.some(
        (x, i) =>
          x.from > x.to ||
          outcomes.slice(0, i).some((y) => x.from <= y.to && x.to >= y.from),
      )
    )
      fail("Overlapping payment periods");
    const ids = new Set<string>();
    for (const o of t.offers) {
      if (ids.has(o.id) || (o.parent && !ids.has(o.parent)))
        fail("Invalid version order");
      ids.add(o.id);
    }
    for (const role of ["Renewal", "Previous", "Alternative"])
      if (
        t.offers.filter((o) => o.role === role).length >
        (role === "Alternative" ? 5 : 1)
      )
        fail("Duplicate baseline or too many alternatives");
    if (t.log.some((l) => !ids.has(l.offer))) fail("Invalid reply reference");
  });
export type Case = z.infer<typeof schema>;
export type Offer = z.infer<typeof offerSchema>;
export type Field = z.infer<typeof field>;
export const blank = (role: Offer["role"] = "Renewal"): Offer => ({
  name: role,
  role,
  id: crypto.randomUUID(),
  fields: {},
  docs: [],
  reviewed: false,
  written: false,
  notes: "",
});
export const fresh = (): Case => ({
  version: 1,
  title: "My renewal",
  product: "Home",
  state: "FL",
  demo: false,
  bundled: false,
  offers: [],
  match: [],
  log: [],
});
export const manual = (
  value: string,
  method: Field["method"] = "Manual",
): Field => ({ value, confirmed: true, state: "Present", method });
export const dollars = (v: number | null | undefined) =>
  v == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: v % 100 ? 2 : 0,
        maximumFractionDigits: 2,
      }).format(v / 100);
export const amount = (s?: string) => {
  if (!s) return null;
  const v = s.trim().replace(/^\$\s*/, "");
  if (!/^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/.test(v))
    return null;
  const [n, f = ""] = v.replaceAll(",", "").split(".");
  return Number(n) * 100 + Number(f.padEnd(2, "0"));
};
export const iso = isoDate;
export const today = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export const raw = (o: Offer, k: string) => o.fields[k]?.value.trim() || "";
export const known = (o: Offer, k: string) => {
  const f = o.fields[k];
  return (
    !!f?.confirmed &&
    (f.state === "Present"
      ? !!f.value.trim() &&
        !/^(?:unknown|tbd|pending|\?|unreadable)$/i.test(f.value.trim())
      : ["Not applicable", "Explicitly absent"].includes(f.state))
  );
};
export const shown = (o: Offer, k: string) => {
  const f = o.fields[k];
  return f?.state === "Present" && f.value ? f.value : f?.state || "Unknown";
};
export const read = (o: Offer, k: string) =>
  known(o, k) && o.fields[k].state === "Present" ? raw(o, k) : "";
const money = (o: Offer, k: string) => amount(read(o, k));
const optional = (o: Offer, k: string) =>
  o.fields[k] && o.fields[k].state !== "Not applicable" ? money(o, k) : 0;
function percent(v: string) {
  return /^\d{1,3}(?:\.\d{1,2})?\s*%$/.test(v)
    ? amount(v.slice(0, -1).trim())
    : null;
}
export function deductible(o: Offer, k = "hurricane") {
  const value = read(o, k),
    p = percent(value);
  if (p === null) return amount(value);
  const base = money(o, "base"),
    min = optional(o, "floor"),
    max =
      o.fields.cap && o.fields.cap.state !== "Not applicable"
        ? money(o, "cap")
        : Number.MAX_SAFE_INTEGER;
  if (
    k !== "hurricane" ||
    p > 10000 ||
    !base ||
    min === null ||
    max === null ||
    min > max
  )
    return null;
  return Math.min(
    max,
    Math.max(min, Number((BigInt(base) * BigInt(p) + 5000n) / 10000n)),
  );
}
export function illustration(o: Offer, loss: number | null, k = "hurricane") {
  const d = deductible(o, k);
  if (
    loss === null ||
    loss < 0 ||
    d === null ||
    (k === "hurricane" && !/^(no|none|0)$/i.test(read(o, "priorStorm")))
  )
    return null;
  return Math.min(loss, d);
}
export function termEnd(start: string, m: number) {
  if (!iso(start)) return "";
  const d = new Date(start + "T00:00:00Z");
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + m);
  const target = d.getUTCMonth();
  d.setUTCDate(day);
  if (d.getUTCMonth() !== target) d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
}
export function cost(t: Case, o: Offer) {
  const errors: string[] = [],
    term = Number(read(o, "months")),
    price = money(o, "premium"),
    start = read(o, "start"),
    end = read(o, "end");
  if (price === null) errors.push("Confirm term premium");
  if (![6, 12].includes(term)) errors.push("Need a full 6- or 12-month term");
  if (!iso(start) || !iso(end) || termEnd(start, term) !== end)
    errors.push("Confirm full-term dates");
  const opt = (k: string) => {
    const v = optional(o, k);
    if (v === null) errors.push("Check " + labels[k]);
    return v || 0;
  };
  const termCost =
    (price ?? 0) +
    opt("fee") +
    opt("tax") +
    opt("installments") -
    opt("credit");
  const once =
      opt("once") +
      opt("cancellation") +
      opt("overlap") -
      opt("rebate") -
      opt("refund"),
    other = opt("related") + opt("lostBundle");
  if (termCost < 0) errors.push("Credits exceed cost");
  if (o.fields.subtotal && opt("subtotal") !== price)
    errors.push("Check itemized total");
  if (opt("deposit") > termCost) errors.push("Check credited deposit");
  const schedule = read(o, "schedule")
    .split(/[;\n]/)
    .map((s) => amount(s));
  if (
    o.fields.schedule &&
    (!read(o, "schedule") ||
      schedule.some((n) => n === null) ||
      schedule.reduce<number>((a, b) => a + (b ?? 0), 0) !== termCost)
  )
    errors.push("Payment schedule mismatch");
  const main = errors.length ? null : (termCost * 12) / term;
  const companion = t.bundled ? money(o, "auto") : 0;
  if (companion === null) errors.push("Confirm companion auto premium");
  const total =
    main === null || companion === null ? null : main + companion * 2 + other;
  if (total !== null && total + once < 0)
    errors.push("Credits exceed first-year cost");
  return {
    main,
    total,
    errors,
    termCost: main === null ? null : termCost,
    companion: companion === null ? null : companion * 2,
    other,
    once,
    first: total === null || errors.length ? null : total + once,
    term,
    schedule,
  };
}
export function required(t: Case) {
  return Array.from(
    new Set([
      "exposure",
      "form",
      "conditions",
      "exclusions",
      "bundle",
      "discounts",
      ...(t.product === "Auto"
        ? [
            "drivers",
            "vehicles",
            "usage",
            "bi",
            "pd",
            "um",
            "comp",
            "collision",
            "excluded",
            "vehicleRows",
            ...(t.state === "FL" ? ["pip"] : []),
          ]
        : t.product === "Home"
          ? [
              "occupancy",
              "dwelling",
              "aop",
              "wind",
              "roof",
              "valuation",
              "liability",
              "water",
              ...(t.state === "FL" ? ["base", "hurricane", "priorStorm"] : []),
            ]
          : ["additional"]),
      ...t.match,
    ]),
  );
}
const normalized = (o: Offer, k: string) => {
  const v = shown(o, k).trim().toLowerCase().replace(/\s+/g, " ");
  if (
    k === "conditions" &&
    /^(none|no conditions|no pending conditions|sin condiciones pendientes|sin condiciones|no conditions pending)[.!]?$/.test(
      v,
    )
  )
    return "none";
  if (
    [
      "dwelling",
      "base",
      "premium",
      "aop",
      "liability",
      "water",
      "comp",
      "collision",
      "floor",
      "cap",
      "auto",
    ].includes(k)
  )
    return amount(v) ?? v;
  return v;
};
// Only narrowly worded, affirmative clearances override the condition check.
// Unfamiliar wording remains open for review instead of inferring approval.
export function cleared(value: string) {
  const text = value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[.!]+$/, "")
    .replace(/\s+/g, " ");
  return /^(none|no|n\/a|unconditional|approved without conditions|no (?:pending |outstanding |underwriting )?(?:conditions?|inspections?|requirements?)(?: pending| required| outstanding)?|inspection (?:complete|passed)|sin condiciones(?: pendientes)?|ninguna|no requiere inspeccion|sin requisitos pendientes)$/.test(
    text,
  );
}
export function compare(
  t: Case,
  o: Offer,
  b = t.offers.find((a) => a.role === "Renewal"),
  asOf = today(),
) {
  const row = cost(t, o),
    base = b ? cost(t, b) : null;
  const issues = [...row.errors],
    differences: string[] = [];
  const unresolved: string[] = [];
  const historical = o.role === "Previous";
  if (!b) issues.push("Missing baseline");
  if (b && b.id !== o.id && base)
    for (const msg of base.errors) issues.push("Baseline · " + msg);
  if (!o.reviewed || !b?.reviewed) issues.push("Review all material terms");
  if (!o.written || !b?.written) issues.push("Obtain written prices");
  if (
    b &&
    o.id !== b.id &&
    !historical &&
    b.role !== "Previous" &&
    ["start", "end"].some((k) => read(o, k) !== read(b, k))
  )
    issues.push("Different policy dates");
  const keys = new Set(
    [
      ...required(t),
      ...Object.keys(o.fields),
      ...Object.keys(b?.fields || {}),
    ].filter(
      (k) =>
        ![
          ...costFields,
          "premium",
          "start",
          "end",
          "months",
          "expires",
          "deadline",
        ].includes(k),
    ),
  );
  for (const a of [o, ...(b && o !== b ? [b] : [])]) {
    const exp = read(a, "expires");
    const due = read(a, "deadline");
    if (
      !historical &&
      a.role !== "Previous" &&
      a.fields.deadline &&
      a.fields.deadline.state === "Present" &&
      (!iso(due) || due < asOf)
    )
      issues.push("Check response deadline");
    if (
      !historical &&
      a.role !== "Previous" &&
      ((a.fields.expires &&
        a.fields.expires.state !== "Not applicable" &&
        (!iso(exp) || exp < asOf)) ||
        (read(a, "end") && read(a, "end") <= asOf))
    )
      issues.push("Check validity or expiry");
    if (
      Object.values(a.fields).some(
        (f) =>
          !f.confirmed ||
          ["Unknown", "Unreadable", "Conflicting"].includes(f.state),
      )
    )
      issues.push("Unresolved evidence");
    if (
      t.product === "Home" &&
      t.state === "FL" &&
      a.fields.hurricane?.state === "Present" &&
      deductible(a) === null
    )
      issues.push("Confirm deductible and basis");
    if (
      a.fields.conditions?.state === "Present" &&
      !cleared(read(a, "conditions"))
    )
      issues.push("Confirm underwriting clearance");
    if (
      t.log.some(
        (e, i, all) =>
          e.offer === a.id &&
          ["Unresolved", "Contradicted"].includes(e.status) &&
          !all
            .slice(i + 1)
            .some(
              (n) =>
                n.offer === a.id &&
                n.key === e.key &&
                n.status === "Confirmed in writing",
            ),
      )
    )
      issues.push("Unresolved reply");
  }
  for (const k of keys) {
    if (!b || !known(o, k) || !known(b, k)) unresolved.push(k);
    else if (normalized(o, k) !== normalized(b, k)) differences.push(k);
  }
  if (unresolved.length) issues.push("Missing or unverified fields");
  if (differences.length) issues.push("Terms differ");
  const delta = (a?: number | null, v?: number | null) =>
    a == null || v == null ? null : a - v;
  const priceDelta = delta(base?.main, row.main),
    household = delta(base?.total, row.total),
    first = delta(base?.first, row.first);
  const matched =
    base?.total != null &&
    row.total !== null &&
    b?.id !== o.id &&
    !issues.length &&
    !historical &&
    b?.role !== "Previous";
  const payment = money(o, "paid"),
    basePay = b ? money(b, "paid") : null;
  const realized =
    matched &&
    o.role === "Payment" &&
    b?.written &&
    o.written &&
    read(o, "period") &&
    read(o, "period") === read(b, "period")
      ? delta(basePay, payment)
      : null;
  return {
    row,
    issues: [...new Set(issues)],
    differences,
    unresolved,
    priceDelta,
    household,
    first,
    matched,
    projected: matched ? household : null,
    projectedFirstYear: matched ? first : null,
    realized,
    percent:
      priceDelta != null && base?.main
        ? Math.round((-priceDelta * 10000) / base.main) / 100
        : null,
    deductible: deductible(o),
  };
}
export function report(t: Case) {
  return t.offers.map((o, i) => ({
    version: i + 1,
    role: o.role,
    ...compare(t, o),
  }));
}
export function demo(): Case {
  const t = {
    ...fresh(),
    title: "Sarasota home + auto",
    bundled: true,
    demo: true,
  };
  const specs: [string, Offer["role"], number, number, string, string?][] = [
    ["Last year", "Previous", 4200, 900, "2%"],
    ["Your renewal", "Renewal", 4950, 900, "2%"],
    ["Outside quote", "Alternative", 4350, 990, "5%"],
    ["Matched revision", "Revision", 4800, 990, "2%", "case2"],
    ["Revised renewal", "Revision", 4750, 900, "2%", "case1"],
  ];
  t.offers = specs.map(([name, role, p, a, h, parent], i) => {
    const f: Record<string, string> = {
      premium: String(p),
      auto: String(a),
      months: "12",
      start: i ? "2027-03-01" : "2026-03-01",
      end: i ? "2028-03-01" : "2027-03-01",
      base: "500000",
      dwelling: "500000",
      hurricane: h,
      exposure: "Home A • Vehicle A",
      conditions: "None",
      exclusions: "Standard schedule A",
      form: "HO-3",
      discounts: "As shown in totals",
      bundle: "Companion cost included separately",
      occupancy: "Owner occupied",
      priorStorm: "No",
      wind: "Included",
      roof: "Replacement cost",
      valuation: "Replacement cost",
      water: "10000",
      liability: "300000",
      aop: "2500",
    };
    return {
      ...blank(role),
      id: "case" + i,
      parent,
      name,
      reviewed: true,
      written: true,
      fields: Object.fromEntries(
        Object.entries(f).map(([k, v]) => [
          k,
          {
            ...manual(v, "Example"),
            page: ["auto", "bundle", "discounts"].includes(k) ? 2 : 1,
            excerpt: labels[k] + ": " + v,
            raw: v,
          },
        ]),
      ),
    };
  });
  return t;
}
