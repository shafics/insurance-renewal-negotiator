import { labels, type Offer, type Field, amount, iso } from "./core.ts";
const aliases: Record<string, string> = {
  "total policy premium": "premium",
  "annual premium": "premium",
  "prima total": "premium",
  "total premium": "premium",
  "policy premium": "premium",
  "prima anual": "premium",
  "total term premium": "premium",
  "premium for policy period": "premium",
  premium: "premium",
  "policy term": "months",
  term: "months",
  "vigencia meses": "months",
  effective: "start",
  "fecha de inicio": "start",
  expires: "end",
  "fecha de vencimiento": "end",
  "expiry date": "end",
  "dwelling coverage": "dwelling",
  "coverage a": "dwelling",
  "coverage a dwelling": "dwelling",
  dwelling: "dwelling",
  vivienda: "dwelling",
  "deducible por huracán": "hurricane",
  "deducible de huracán": "hurricane",
  hurricane: "hurricane",
  "hurricane basis": "base",
  "hurricane deductible base": "base",
  "all other perils deductible": "aop",
  "other perils deductible": "aop",
  "roof valuation": "roof",
  "personal liability limit": "liability",
  collision: "collision",
  comprehensive: "comp",
  "uninsured motorist": "um",
  "coverage b": "other",
  "coverage c": "contents",
  "coverage d": "ale",
  "bodily injury liability": "bi",
  "property damage liability": "pd",
  pip: "pip",
  "named storm deductible": "named",
  "wind deductible": "wind",
  "auto premium (6 months)": "auto",
  "coverage a - dwelling": "dwelling",
  "dwelling (coverage a)": "dwelling",
};
const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
const dict = new Map([
  ...Object.entries(labels).map(([k, v]) => [norm(v), k] as [string, string]),
  ...Object.entries(aliases),
]);
const keys = [...dict.keys()].sort((a, b) => b.length - a.length);
const moneyKeys = new Set(
  "premium auto dwelling base aop floor cap liability contents other water fee related months tax hurricane comp collision cancellation overlap refund lostBundle once rebate installments credit deposit subtotal".split(
    " ",
  ),
);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const columnLabel = new RegExp(
  "(?:" +
    keys
      .filter((k) => moneyKeys.has(dict.get(k)!))
      .map(escape)
      .join("|") +
    ")(?=[\\s:.=–—-])",
  "i",
);
// A grid can hold multiple label/value pairs or a header and an aligned row.
// Refuse to pair grid cells when column counts disagree.
function lines(text: string) {
  const raw = text.split(/\r?\n/),
    out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    const line = raw[i].trim();
    if (!line || line.length > 700) continue;
    const cells = (v: string) =>
      v
        .split(/\s*\|\s*|\t+| {2,}/)
        .map((s) => s.trim())
        .filter(Boolean);
    const headers = cells(line);
    if (
      headers.length > 1 &&
      headers.every((k) => moneyKeys.has(dict.get(norm(k)) || ""))
    ) {
      const values = cells(raw[i + 1] ?? "");
      if (
        values.length === headers.length &&
        values.every((v) => /^[\s$()−–—\d%.,+-]+$/.test(v))
      ) {
        headers.forEach((h, j) => out.push(h + ": " + values[j]));
        i++;
      }
      continue;
    }
    // Split only after numeric values so prose and compound labels stay intact.
    const chunks = line.split(
      new RegExp("(?<=[\\d%)])(?:[ \\t|]+)(?=" + columnLabel.source + ")", "i"),
    );
    out.push(...chunks);
  }
  return out;
}
export function extract(pages: { text: string; ocr: boolean }[], doc: string) {
  const results: Record<string, Field> = {};
  pages.forEach(({ text, ocr }, page) => {
    for (const raw of lines(text)) {
      if (raw.length > 350 || !raw.trim()) continue;
      const line = norm(raw).replace(/[|：]/g, ":");
      const label = keys.find(
        (k) => line.startsWith(k) && /^[\s:.=\-]/.test(line.slice(k.length)),
      );
      if (!label) continue;
      const key = dict.get(label)!;
      let value = line
        .slice(label.length)
        .replace(/^[\s:.=]+/, "")
        .trim();
      if (!value || value.length > 200) continue;
      if (key === "months")
        value = value.replace(/\s*(months?|mos?|meses)$/i, "");
      if (["start", "end", "expires", "inspection", "deadline"].includes(key)) {
        const m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        if (m)
          value =
            m[3] + "-" + m[1].padStart(2, "0") + "-" + m[2].padStart(2, "0");
        if (!iso(value)) continue;
      }
      let ambiguous = false;
      if (moneyKeys.has(key)) {
        if (/^[-−–—+()]|^\$\s*[-−–—+(]|[-−–—)]$/.test(value)) {
          // Keep the sign and evidence. A human must classify a credit or refund.
          ambiguous = true;
        } else {
          value = value.replace(/^\$\s*/, "");
          if (key === "hurricane" && /^\d+(\.\d+)?\s*%$/.test(value))
            value = value.replace(/\s/g, "");
          else {
            const n = amount(value);
            if (n === null) {
              if (!/^[\d$.,\s%]+$/.test(value)) continue;
              ambiguous = true;
            } else value = String(n / 100);
          }
        }
      }
      const prev = results[key];
      if (prev && prev.value !== value) {
        prev.state = "Conflicting";
        prev.excerpt = (
          prev.excerpt +
          " / p." +
          (page + 1) +
          " " +
          raw.trim()
        ).slice(0, 400);
        continue;
      }
      if (!prev)
        results[key] = {
          value,
          raw: value,
          state: ambiguous ? "Conflicting" : "Present",
          confirmed: false,
          doc,
          method: ocr ? "OCR" : "Text",
          page: page + 1,
          excerpt: raw.trim().slice(0, 400),
        };
    }
  });
  return results;
}
export function merge(
  o: Offer,
  found: Record<string, Field>,
  kind: string,
  hash: string,
  pages: number,
  issued: string,
) {
  const next = structuredClone(o);
  if (o.docs.some((d) => d.hash === hash))
    throw Error("This file is already attached.");
  if (o.docs.length >= 15) throw Error("A version can hold 15 files.");
  next.reviewed = false;
  next.written = false;
  next.docs.push({
    hash,
    kind,
    pages,
    issued,
    added: new Date().toISOString(),
  });
  for (const [k, f] of Object.entries(found)) {
    const old = o.fields[k];
    if (old && old.value.toLowerCase() !== f.value.toLowerCase()) {
      f.state = "Conflicting";
      f.history = [
        ...(old.history || []),
        `${old.value} • ${old.method} ${old.page ? "p." + old.page : ""} ${old.doc?.slice(0, 8) ?? ""}`.slice(
          0,
          400,
        ),
      ].slice(-100);
    }
    next.fields[k] = f;
  }
  return next;
}
