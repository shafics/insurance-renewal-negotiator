import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  FileUp,
  Check,
  ShieldCheck,
  FileText,
  Undo2,
  X,
  ChevronRight,
} from "lucide-react";
import {
  type Case,
  type Offer,
  type Field,
  offerSchema,
  labels,
  raw,
  read,
  known,
  termStates,
  basic,
  home,
  car,
  costFields,
  mitigation,
  required,
  cost,
  dollars,
  iso,
} from "./core.ts";
import { parseFile, ready } from "./reader.ts";
import { merge } from "./parse.ts";
const docTypes = [
  "Declarations",
  "Quote",
  "Endorsement",
  "Wind inspection",
  "Discount notice",
  "Agent reply",
  "Revised quote",
  "Issued policy",
  "Proof of payment",
  "Other",
];
export function Editor({
  t,
  initial,
  save,
  cancel,
}: {
  t: Case;
  initial: Offer;
  save: (o: Offer) => void;
  cancel: () => void;
}) {
  const [o, set] = useState(initial),
    [before, B] = useState<Offer[]>([]),
    [busy, P] = useState(""),
    [msg, M] = useState(""),
    [kind, K] = useState(docTypes[0]),
    [date, D] = useState(""),
    [lang, G] = useState("eng"),
    [cache, C] = useState<Record<string, string[]>>({}),
    [evidence, E] = useState(""),
    [kit, T] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    ready.then(T);
    return () => abort.current?.abort();
  }, []);
  const req = required(t);
  const change = (patch: Partial<Offer>, invalidate = true) => {
    B((old) => [...old.slice(-19), o]);
    set({
      ...o,
      ...(invalidate ? { reviewed: false, written: false } : {}),
      ...patch,
    });
  };
  const field = (k: string, v: Partial<Field>) => {
    const fields = { ...o.fields };
    const prev = fields[k];
    const start: Field = prev || {
      value: "",
      confirmed: false,
      state: "Present",
      method: "Manual",
    };
    if (v.value === "" && start.method === "Manual") {
      delete fields[k];
    } else
      fields[k] = {
        ...start,
        ...v,
        ...(v.value !== undefined &&
        v.value !== start.value &&
        start.raw &&
        start.value === start.raw
          ? { history: [...(start.history ?? []), start.value].slice(-100) }
          : {}),
      };
    change({ fields });
  };
  const result = cost(t, o);
  const gaps = [...new Set([...req, ...Object.keys(o.fields)])].filter(
    (k) => !known(o, k),
  );
  const active = o.fields[evidence];
  const [fileNotice, N] = useState("");
  async function load(file: File) {
    const ac = new AbortController();
    abort.current = ac;
    P("Opening file…");
    M("");
    N("");
    const timeout = setTimeout(() => ac.abort("timeout"), 90000);
    try {
      const r = await Promise.race([
        parseFile(file, lang, ac.signal, P),
        new Promise<never>((_, reject) =>
          ac.signal.addEventListener("abort", () =>
            reject(
              Error(
                ac.signal.reason === "timeout"
                  ? "Timed out. Try a smaller file."
                  : "Import canceled.",
              ),
            ),
          ),
        ),
      ]);
      C((old) => ({ ...old, [r.hash]: r.pages.map((p) => p.text) }));
      if (o.docs.some((d) => d.hash === r.hash)) {
        N("Source reattached. No duplicate fields were added.");
        return;
      }
      const found = Object.keys(r.found);
      change(merge(o, r.found, kind, r.hash, r.pages.length, date));
      E(found[0] || "");
      N(
        `${found.length} fields found on ${r.pages.length} page(s). ${found.length ? "Verify each value, including dates and totals." : "Enter the values manually."}`,
      );
    } catch (e) {
      M(
        e instanceof Error &&
          /^(Use |This file|Import |Timed out|Split |A version)/.test(e.message)
          ? e.message
          : "Could not read this file. Use a smaller, unlocked copy or enter manually.",
      );
    } finally {
      clearTimeout(timeout);
      abort.current = null;
      P("");
    }
  }
  function box(k: string) {
    const f = o.fields[k];
    const dateField = [
      "start",
      "end",
      "expires",
      "inspection",
      "deadline",
    ].includes(k);
    const needs =
      f && (!known(o, k) || (f.raw !== undefined && f.raw !== f.value));
    return (
      <div key={k} className={"fieldbox " + (needs ? "flag" : "")}>
        <label>
          {labels[k]}
          {req.includes(k) ? " *" : ""}
          <input
            type={dateField ? "date" : "text"}
            aria-label={labels[k]}
            maxLength={400}
            value={f?.value ?? ""}
            placeholder={
              k === "months"
                ? "6 or 12"
                : k === "schedule"
                  ? "500; 500; 500"
                  : k === "priorStorm"
                    ? "Yes / No"
                    : k === "hurricane"
                      ? "2% or 10000"
                      : k === "vehicleRows"
                        ? "Car A $500 / $1000, Car B …"
                        : req.includes(k)
                          ? "Confirm from document"
                          : "Optional"
            }
            onChange={(e) =>
              field(k, {
                value: e.target.value,
                confirmed: f?.method === "Manual" || !f,
                state: "Present",
              })
            }
          />
        </label>
        {(f || req.includes(k)) && (
          <div className="fieldtools">
            <select
              aria-label={labels[k] + " status"}
              value={f?.state || "Unknown"}
              onChange={(e) =>
                field(k, {
                  state: e.target.value as Field["state"],
                  confirmed: ["Explicitly absent", "Not applicable"].includes(
                    e.target.value,
                  ),
                })
              }
            >
              {termStates.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            {f?.page && (
              <button type="button" onClick={() => E(k)} className="link">
                {f.method} p.{f.page}
              </button>
            )}
            {f?.state === "Present" && f.method !== "Manual" && (
              <button
                type="button"
                className="link"
                onClick={() => field(k, { confirmed: !f.confirmed })}
              >
                {f.confirmed ? "✓ Checked" : "Verify"}
              </button>
            )}
          </div>
        )}
        {f?.state === "Conflicting" && (
          <small className="alert">
            Check the original sign and amount. Resolve conflicts before
            verifying. Enter a confirmed credit separately as a positive amount.
          </small>
        )}
        {f?.history?.length ? (
          <small>Earlier value · {f.history.at(-1)}</small>
        ) : null}
      </div>
    );
  }
  const block = (title: string, keys: string[], open = false, hint = "") => (
    <details className="section" open={open || undefined}>
      <summary>
        {title}
        <span>
          {keys.filter((k) => known(o, k)).length} / {keys.length} reviewed
        </span>
      </summary>
      {hint && <p>{hint}</p>}
      <div className="formgrid">{keys.map(box)}</div>
    </details>
  );
  function commit() {
    const r = offerSchema.safeParse(o);
    if (!r.success) {
      M("Review the version name, fields and document limits.");
      return;
    }
    save(r.data);
  }
  const listed = [
    ...basic,
    ...costFields,
    ...(t.product === "Home"
      ? [...home, ...mitigation]
      : t.product === "Auto"
        ? car
        : []),
    "additional",
  ];
  const shownBasic = [
    ...basic.slice(0, 4),
    ...(t.bundled ? ["auto"] : []),
    ...basic.slice(4),
  ];
  return (
    <div className="editor">
      <div className="bar">
        <button className="link" onClick={cancel}>
          <ArrowLeft />
          Back to comparison
        </button>
        <span className="muted">{o.role}</span>
      </div>
      <h1>
        {t.offers.some((x) => x.id === o.id)
          ? "Review details"
          : "Add " + o.role.toLowerCase()}
      </h1>
      <p>
        Use aliases. Type amounts in USD. An asterisk marks a matching
        requirement. You can save incomplete versions.
      </p>
      <div className="layout">
        <div>
          <section className="panel">
            <div className="bar">
              <h2>Read a document</h2>
              <small>
                {kit ? "Offline reader ready" : "Preparing reader…"}
              </small>
            </div>
            <div className="formgrid three">
              <label>
                Document type
                <select value={kind} onChange={(e) => K(e.target.value)}>
                  {docTypes.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Issue date
                <input
                  type="date"
                  value={date}
                  onChange={(e) => D(e.target.value)}
                />
              </label>
              <label>
                Scan language
                <select value={lang} onChange={(e) => G(e.target.value)}>
                  <option value="eng">English</option>
                  <option value="spa">Español</option>
                </select>
              </label>
            </div>
            <div
              className="drop"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!busy && e.dataTransfer.files[0])
                  load(e.dataTransfer.files[0]);
              }}
            >
              {busy ? (
                <>
                  <span role="status">{busy}</span>
                  <button onClick={() => abort.current?.abort()}>
                    Cancel import
                  </button>
                </>
              ) : (
                <>
                  <FileUp />
                  <label className="upload">
                    Choose a document
                    <input
                      type="file"
                      aria-label="Choose a document"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => {
                        if (e.target.files?.[0]) load(e.target.files[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <small>or drop a PDF, PNG or JPEG · 16 MB · 60 pages</small>
                </>
              )}
            </div>
            {fileNotice && <p role="status">{fileNotice}</p>}
            {o.docs.map((d) => (
              <small key={d.hash}>
                {d.kind} · {d.hash.slice(0, 8)} · {d.pages} page(s) {d.issued}{" "}
                {cache[d.hash] ? "" : "· reattach to view full text"}
              </small>
            ))}
            {msg && <p role="alert">{msg}</p>}
          </section>
          <fieldset disabled={!!busy}>
            <div className="panel">
              <div className="bar">
                <h2>Version details</h2>
                <button
                  className="link"
                  disabled={!before.length}
                  onClick={() => {
                    set(before.at(-1)!);
                    B(before.slice(0, -1));
                  }}
                >
                  <Undo2 /> Undo
                </button>
              </div>
              <label>
                Version name
                <input
                  maxLength={50}
                  value={o.name}
                  onChange={(e) => change({ name: e.target.value }, false)}
                />
              </label>
              {block(
                "Premium and term",
                shownBasic,
                true,
                "Enter the full term total, including charges already on the policy. End date is the expiration date. Use a different version for each written offer.",
              )}
              {block(
                "Costs and payments",
                costFields.filter((k) => k !== "auto"),
                false,
                "Only enter extra amounts outside the term premium. List the actual installments, including credited deposit, separated by semicolons. Other annual cost includes related policies. Break out cancellation, overlap and confirmed refunds. Enter annual bundle loss only if absent from all other premiums. Add each amount once.",
              )}
              {t.product === "Home" &&
                block(
                  "Property and coverage",
                  home,
                  false,
                  "Confirm the percentage base, floor and cap before accepting a hurricane amount. Keep separate flood insurance distinct.",
                )}
              {t.product === "Home" &&
                t.state === "FL" &&
                block(
                  "Wind mitigation",
                  mitigation,
                  false,
                  "Check the inspection date, documented features and whether a credit appears. A four-point inspection is separate. Ask about missing credits.",
                )}
              {t.product === "Auto" &&
                block(
                  "Drivers and vehicles",
                  car,
                  false,
                  "For multiple vehicles, enter aliases and all limits and deductibles per car in a consistent order. Preserve split and combined limits separately.",
                )}
              {block("Other terms", [
                "additional",
                ...Object.keys(o.fields).filter((k) => !listed.includes(k)),
              ])}
              <label>
                Private notes
                <textarea
                  rows={2}
                  value={o.notes}
                  onChange={(e) => change({ notes: e.target.value }, false)}
                  maxLength={400}
                />
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={o.written}
                  onChange={(e) => change({ written: e.target.checked }, false)}
                />
                I have verified the written price and any conditions.
              </label>
              <label className="check">
                <input
                  type="checkbox"
                  checked={o.reviewed}
                  onChange={(e) =>
                    change({ reviewed: e.target.checked }, false)
                  }
                />
                I reviewed material terms, fee inclusion, discounts and the
                applicable deductible rules.
              </label>
            </div>
          </fieldset>
        </div>
        <aside className="editSide">
          <section className="panel">
            <h3>Annual household cost</h3>
            <b className="big">{dollars(result.total)}</b>
            {result.errors.map((s) => (
              <small key={s}>{s}</small>
            ))}
            <small>{gaps.length} fields need attention</small>
            {gaps.length > 0 && (
              <details>
                <summary>Review queue</summary>
                {gaps.map((k) => (
                  <button
                    className="link"
                    key={k}
                    onClick={() => {
                      const el = document.querySelector<HTMLInputElement>(
                        'input[aria-label="' + labels[k] + '"]',
                      );
                      const d = el?.closest("details");
                      if (d) d.open = true;
                      el?.focus();
                    }}
                  >
                    {labels[k]}
                  </button>
                ))}
              </details>
            )}
            <button className="primary wide" disabled={!!busy} onClick={commit}>
              <Check /> Save version
            </button>
          </section>
          {active && (
            <section className="panel proof" aria-label="Evidence">
              <div className="bar">
                <h3>{labels[evidence]}</h3>
                <button
                  aria-label="Close evidence"
                  className="link"
                  onClick={() => E("")}
                >
                  <X />
                </button>
              </div>
              <small>
                {active.method} · page {active.page} · {active.doc?.slice(0, 8)}
              </small>
              <blockquote>{active.excerpt}</blockquote>
              {active.doc && cache[active.doc] && (
                <details>
                  <summary>Page text</summary>
                  <pre>{cache[active.doc][(active.page || 1) - 1]}</pre>
                </details>
              )}
              <small>Original · {active.raw}</small>
              <strong>Current · {active.value}</strong>
              {active.state === "Present" && !active.confirmed && (
                <button
                  className="wide"
                  onClick={() => field(evidence, { confirmed: true })}
                >
                  Confirm value
                </button>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
