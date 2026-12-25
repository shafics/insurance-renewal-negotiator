import {
  type Case,
  type Offer,
  read,
  labels,
  cost,
  compare,
  amount,
  dollars,
  manual,
  deductible,
  known,
  iso,
  today,
} from "./core.ts";
import { requestText } from "./outputs.ts";

export const choices = [
  "Senior married couple",
  "Single female driver",
  "Family with young drivers",
  "$150k · pre-2001, no mitigation",
  "$150k · pre-2001, mitigation",
  "$300k · new construction",
];
export type Rate = { name: string; sample: number };
export function summaryRates(rows: Rate[]) {
  const cents = rows
    .map((r) => Math.round(r.sample * 100))
    .sort((a, b) => a - b);
  if (!cents.length || cents.some((c) => !Number.isSafeInteger(c) || c < 1))
    return null;
  const j = cents.length >> 1;
  return {
    low: cents[0],
    median: Math.round((cents[j] + cents[(cents.length - 1) >> 1]) / 2),
    high: cents.at(-1)!,
  };
}
export type Finding = {
  title: string;
  reason: string;
  ask: string;
  key: string;
};
export function findings(t: Case, o: Offer) {
  const list: Finding[] = [];
  const discounts = read(o, "discounts");
  const add = (key: string, title: string, reason: string, ask: string) =>
    list.push({ key, title, reason, ask });
  const mentioned = (re: RegExp) =>
    re.test(discounts) &&
    !/\b(missing|none|not|no|denied|removed)\b/i.test(discounts);
  if (!mentioned(/multi[- ]?policy|bundl|home and auto/i))
    add(
      "bundle",
      "Multi-policy price",
      t.bundled
        ? "Two policies are in this review. Their net discount is unclear."
        : "No specific multi-policy credit recorded.",
      "Please itemize the standalone and bundled prices for all policies, including any lost credits.",
    );
  if (!mentioned(/paid in full|pay in full|paperless|autopay/i))
    add(
      "installments",
      "Payment options",
      read(o, "installments")
        ? "Installment charges are recorded."
        : "No payment-method discount recorded.",
      "Can you compare total costs for installments, automatic payment and paying in full, including fees?",
    );
  if (t.product === "Home") {
    if (t.state === "FL") {
      const features = ["inspection", "deck", "opening", "geometry"].filter(
        (k) => read(o, k),
      );
      const wind = read(o, "windcredit");
      if (!/^(yes|applied|included|si|sí)$/i.test(wind) && !(amount(wind) ?? 0))
        add(
          "windcredit",
          "Wind mitigation",
          features.length
            ? "On file · " +
                features.map((k) => labels[k]).join(", ") +
                ". No clear wind credit recorded."
            : "No confirmed wind credit or supporting features recorded.",
          "Would an up-to-date wind mitigation inspection support credits for the roof connections, deck attachment or protected openings? Which are already applied?",
        );
      if (
        !read(o, "version") ||
        !read(o, "inspection") ||
        /yes|changed/i.test(read(o, "changes"))
      )
        add(
          "inspection",
          "Inspection evidence",
          "Confirm which inspection report the insurer used.",
          "Please confirm the accepted wind form version, inspection date, material changes and any required photos.",
        );
      if (
        !read(o, "hurricane") ||
        !read(o, "base") ||
        deductible(o) === null ||
        !/^(no|none|0)$/i.test(read(o, "priorStorm"))
      )
        add(
          "hurricane",
          "Hurricane deductible",
          "The dollar amount or prior loss history needs confirmation.",
          "Please confirm the percentage basis, minimum, maximum and effect of any prior hurricane loss this year.",
        );
    }
    if (
      !read(o, "roofAge") ||
      !read(o, "roofDed") ||
      !/replacement cost/i.test(read(o, "roof"))
    )
      add(
        "roofAge",
        "Roof records",
        "Check roof age, settlement method and separate deductibles.",
        "Which roof age and material are on file? Can documentation update the price without changing the settlement schedule or deductible?",
      );
    if (!mentioned(/alarm|security|protective|sprinkler/i))
      add(
        "discounts",
        "Protective devices",
        "No protective-device credit is specified.",
        "Are any documented monitored alarms, leak sensors or other protective devices eligible for a discount?",
      );
  }
  if (t.product === "Auto" || t.bundled) {
    if (!mentioned(/safe driv|accident[- ]free|claim[- ]?free/i))
      add(
        "usage",
        "Driver record",
        "The record has no clear safe-driver credit.",
        "Are all eligible safe-driver, accident-free or defensive-driving discounts reflected?",
      );
    if (!mentioned(/mileage|low miles/i))
      add(
        "usage",
        "Mileage and use",
        "Compare recorded mileage with actual vehicle use.",
        "Which yearly mileage and vehicle use are on file, and what proof is needed to correct them?",
      );
    if (!mentioned(/multi[- ]?car|multi[- ]?vehicle/i))
      add(
        "vehicles",
        "Vehicle discounts",
        "Check separately for each insured vehicle.",
        "If applicable, are multi-car or vehicle safety equipment discounts included?",
      );
  }
  return list;
}
export function quoteDraft(
  t: Case,
  o: Offer,
  carrier: string,
  addChecks: boolean,
) {
  const base = t.offers.find((v) => v.role === "Renewal") || o;
  const dims =
    t.product === "Home"
      ? ["dwelling", "liability", "aop", "hurricane", "water", "roofDed"]
      : t.product === "Auto"
        ? ["bi", "pd", "um", "pip", "comp", "collision"]
        : ["liability", "contents", "aop"];
  const fields = dims
    .map((k) => [labels[k], read(base, k)])
    .filter(([, v]) => /^[\d$.,% /]{1,26}$/.test(v));
  return [
    "Hello" + (carrier ? " " + carrier : "") + ",",
    "",
    "Please provide a written " +
      t.product.toLowerCase() +
      " quote with the same terms as my renewal. Flag every difference, including exclusions and conditions.",
    ...fields.map(([k, v]) => "• " + k + " · " + v),
    t.product === "Home"
      ? "Please confirm roof settlement, wind and water limits and any separate deductibles."
      : t.product === "Auto"
        ? "Please confirm limits, vehicle use, deductibles, stacking and excluded drivers for each vehicle."
        : "",
    ...(addChecks ? findings(t, base).map((x) => "• " + x.ask) : []),
    "Please itemize the full-term premium, dates, every fee, installment total, discounts, inspection requirements and quote expiration. Let me know how to supply any additional details securely.",
    "Thank you.",
  ].join("\n");
}
export const switchKeys = [
  "cancellation",
  "overlap",
  "refund",
  "lostBundle",
] as const;
export function switching(t: Case, o: Offer, values: Record<string, string>) {
  const base = t.offers.find((v) => v.role === "Renewal");
  const next = structuredClone(o);
  for (const key of switchKeys) {
    const v = values[key]?.trim() || "0";
    if (amount(v) === null) return null;
    next.fields[key] = manual(v);
  }
  if (!base || o.id === base.id || o.role === "Previous") return null;
  const row = cost(t, next),
    b = cost(t, base);
  if (
    row.first === null ||
    b.first === null ||
    b.total === null ||
    row.total === null
  )
    return null;
  const yearly = b.total - row.total;
  const first = b.first - row.first;
  return {
    yearly,
    first,
    net: row.once - b.once,
    months:
      yearly > 0
        ? Math.ceil((12 * Math.max(0, row.once - b.once)) / yearly)
        : null,
    total: row.first,
  };
}
export function roofScenarios(o: Offer) {
  if (
    !known(o, "base") ||
    !amount(read(o, "base")) ||
    !/^(no|none|0)$/i.test(read(o, "priorStorm"))
  )
    return [];
  const original = deductible(o);
  return ["2%", "5%", "10%"].map((rate) => {
    const value = deductible({
      ...o,
      fields: { ...o.fields, hurricane: manual(rate) },
    });
    return {
      rate,
      value,
      change: value === null || original === null ? null : value - original,
    };
  });
}
export function renewalDate(o: Offer, asOf = today()) {
  const dates = [
    "deadline",
    "expires",
    ...(o.role === "Previous" ? [] : ["start"]),
    "end",
  ]
    .map((k) => read(o, k))
    .filter(iso);
  return dates.filter((v) => v >= asOf).sort()[0] || dates.sort().at(-1) || "";
}
export function savedText(before: number, after: number) {
  const delta = before - after,
    n = Math.abs(delta);
  return (
    "Insurance payments · same period\n" +
    (delta === 0
      ? "No change"
      : (n < 10000
          ? "Under $100"
          : dollars(Math.floor(n / 10000) * 10000) +
            " to under " +
            dollars((Math.floor(n / 10000) + 1) * 10000)) +
        (delta > 0 ? " less" : " more")) +
    "\nSelf-reported from payment records. Coverage may differ.\nhttps://depthfirst.dev/skills/insurance"
  );
}
export function game(t: Case, o: Offer) {
  const base = t.offers.find((v) => v.role === "Renewal");
  const diff = compare(t, o)
    .differences.map((k) => labels[k])
    .slice(0, 2)
    .join(", ");
  const ask =
    findings(t, o)[0]?.ask ||
    "Could you check every eligible credit and explain the exclusions?";
  return [
    {
      agent:
        "I can lower the premium if we raise your deductible. Shall I make the change?",
      answers: [
        "Go ahead. A lower premium is enough.",
        "Please show the same deductible first, then price both choices in writing.",
        "Just give me the monthly payment.",
      ],
      correct: 1,
      why:
        "Check the amount you could owe after a loss before comparing premiums." +
        (diff ? " Differences to check here · " + diff + "." : ""),
    },
    {
      agent: "That’s the best price our system gives me.",
      answers: [
        ask,
        "Another insurer promised me half that, even though I have no quote.",
        "Please remove whatever coverage costs the most.",
      ],
      correct: 0,
      why: "Ask for a documented rating or discount review. Avoid inventing competing quotes.",
    },
    {
      agent: t.bundled
        ? "We can switch the home policy today and work out the auto price later."
        : "This price may change after inspection. Can we proceed?",
      answers: [
        "Cancel the current policy immediately.",
        "I’ll assume the price is final.",
        "Please send the written total, all conditions, companion costs and effective dates first.",
      ],
      correct: 2,
      why: "Check the full household cost and confirm replacement coverage before making changes.",
      draft: requestText(t, base ?? o, false, true),
    },
  ];
}
