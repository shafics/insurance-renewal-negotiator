import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  BookOpen,
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  Plus,
  FileText,
  Download,
  FileUp,
  ChevronRight,
  LockKeyhole,
  SlidersHorizontal,
  History,
  Files,
  MessageSquareText,
  Layers,
  CheckCircle2,
  Info,
  Pencil,
  RotateCcw,
  Trash2,
  House as HouseIcon,
  CarFront,
  Check,
  Scale,
  TriangleAlert,
} from "lucide-react";
import {
  type Case,
  type Offer,
  dollars as usd,
  today,
  demo,
  fresh,
  labels,
  compare,
  required,
  blank,
  cost,
  read,
  shown,
  home,
  car,
  products,
  amount,
  illustration,
  schema,
  known,
  iso,
} from "./core.ts";
import { Editor } from "./Editor.tsx";
import { Modal, Exports, Track, Toolkit, repo } from "./Tools.tsx";
import { Savings } from "./Savings.tsx";
import { PiggyBank, Play, ChartNoAxesCombined } from "lucide-react";
import { House } from "./House.tsx";
import "./style.css";
const delta = (n: number | null) =>
  n === null
    ? "Pending"
    : n === 0
      ? "No change"
      : usd(Math.abs(n)) + (n > 0 ? " less" : " more");
function Settings({
  init,
  done,
  creating,
}: {
  init: Case;
  done: (t: Case) => void;
  creating: boolean;
}) {
  const [x, A] = useState(init);
  const patch = (v: Partial<Case>) => A({ ...x, ...v });
  return (
    <>
      <p>
        Use household aliases only. You can add documents or enter your own
        figures on the next screen.
      </p>
      <label>
        Case name
        <input
          maxLength={60}
          value={x.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <div className="formgrid">
        <label>
          Policy type
          <select
            disabled={!!x.offers.length}
            value={x.product}
            onChange={(e) =>
              patch({
                product: e.target.value as Case["product"],
                bundled: false,
                match: [],
              })
            }
          >
            {products.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          State code
          <input
            maxLength={2}
            disabled={!!x.offers.length}
            value={x.state}
            placeholder="FL"
            onChange={(e) =>
              patch({
                state: e.target.value.replace(/[^a-z]/gi, "").toUpperCase(),
              })
            }
          />
        </label>
      </div>
      {x.state !== "FL" || !["Home", "Auto"].includes(x.product) ? (
        <p className="alert">
          General manual comparison. Confirm local rules and specialized
          coverage separately.
        </p>
      ) : null}
      {x.product === "Home" && (
        <label className="check">
          <input
            type="checkbox"
            disabled={!!x.offers.length}
            checked={x.bundled}
            onChange={() => patch({ bundled: !x.bundled })}
          />{" "}
          Include companion auto premiums across offers
        </label>
      )}
      <details>
        <summary>Require additional matching terms</summary>
        <p>
          Any recorded term is compared. Require the following even if missing
          from both documents.
        </p>
        {[
          ...(x.product === "Auto" ? car : x.product === "Home" ? home : []),
          "additional",
        ]
          .filter((k) => !required({ ...x, match: [] }).includes(k))
          .map((k) => (
            <label key={k} className="check">
              <input
                type="checkbox"
                checked={x.match.includes(k)}
                onChange={(e) =>
                  patch({
                    match: e.target.checked
                      ? [...x.match, k]
                      : x.match.filter((v) => v !== k),
                  })
                }
              />
              {labels[k]}
            </label>
          ))}
      </details>
      <button
        className="primary wide"
        disabled={!x.title.trim() || x.state.length !== 2}
        onClick={() => done(x)}
      >
        {creating ? "Continue to renewal" : "Save settings"}
        <ArrowRight />
      </button>
    </>
  );
}
function Summary({
  t,
  o,
  select,
  edit,
  add,
  ask,
}: {
  t: Case;
  o: Offer;
  select: (id: string) => void;
  edit: () => void;
  add: (r: Offer["role"]) => void;
  ask: () => void;
}) {
  const renewal = t.offers.find((a) => a.role === "Renewal"),
    prior = t.offers.find((a) => a.role === "Previous");
  const [baseId, B] = useState(""),
    [all, A] = useState(false),
    [loss, L] = useState("20000"),
    [event, V] = useState("hurricane");
  const baseline =
    t.offers.find((x) => x.id === baseId) ||
    (o.role === "Renewal" ? prior : renewal);
  const c = compare(t, o, baseline),
    b = baseline ? cost(t, baseline) : null;
  const impact = (a?: number | null, d?: number | null) =>
    a == null || d == null ? null : a - d;
  const showDetails = !!baseline && baseline !== o;
  const showEvent = t.product === "Home" && t.state === "FL";
  const active = compare(t, o);
  const list = Array.from(
    new Set([
      ...required(t),
      ...Object.keys(baseline?.fields || {}),
      ...Object.keys(o.fields),
    ]),
  );
  const changes = list.filter(
    (k) =>
      !baseline ||
      shown(o, k) !== shown(baseline, k) ||
      !known(o, k) ||
      !known(baseline, k),
  );
  const issue = active.issues.length;
  const total = renewal ? cost(t, renewal).total : null;
  return (
    <>
      <div className="layout">
        <section className="panel board">
          <div className="bar">
            <h2>Household costs</h2>
            <small>Annualized · USD</small>
          </div>
          <div className="tablehead offerrow">
            <span>Version</span>
            <span>Yearly cost</span>
            <span>vs. renewal</span>
            <i />
          </div>
          {t.offers.map((v) => {
            const r = compare(t, v),
              special = v.role === "Renewal" || v.role === "Previous",
              pending = !special && !r.matched;
            return (
              <button
                key={v.id}
                aria-pressed={o === v}
                className="offerrow offer"
                onClick={() => {
                  select(v.id);
                  B("");
                }}
              >
                <span className="oftitle">
                  <i className={"symbol s" + v.role}>
                    {v.role === "Previous" ? (
                      <History />
                    ) : v.role === "Renewal" ? (
                      <FileText />
                    ) : v.role === "Alternative" ? (
                      <Files />
                    ) : (
                      <CheckCircle2 />
                    )}
                  </i>
                  <span>
                    <strong>{v.name}</strong>
                    <small>
                      {special
                        ? v.role === "Previous"
                          ? "Historical"
                          : r.issues.length
                            ? "Review needed"
                            : "Baseline"
                        : r.differences.length
                          ? "Terms differ"
                          : pending
                            ? "Review needed"
                            : "Matched terms"}
                    </small>
                  </span>
                </span>
                <strong>{usd(r.row.total)}</strong>
                <span
                  className={
                    "pill " +
                    (special || r.household === null
                      ? "neutral"
                      : pending
                        ? "caution"
                        : r.household < 0
                          ? "more"
                          : "less")
                  }
                >
                  {special ? "—" : delta(r.household)}
                </span>
                <ChevronRight />
              </button>
            );
          })}
          <div className="bar below">
            <button
              className="link"
              onClick={() => add("Alternative")}
              disabled={
                t.offers.filter((a) => a.role === "Alternative").length >= 5
              }
            >
              <Plus />
              Add quote
            </button>
            {!prior && (
              <button className="link" onClick={() => add("Previous")}>
                Add previous term
              </button>
            )}
            <button className="link" onClick={() => add("Revision")}>
              Add revision
              <ArrowRight />
            </button>
          </div>
          <small>
            Six-month terms are projected at an unchanged rate. Differences
            include other household policies. Check terms before counting
            savings.
          </small>
        </section>
        <aside className="panel insight">
          <div className="bar">
            <span className="kicker">Selected version</span>
            <button className="link" onClick={edit}>
              <Pencil /> Review
            </button>
          </div>
          <h2>{o.name}</h2>
          <div className="line">
            <span>{t.product} · annual</span>
            <strong>{usd(c.row.main)}</strong>
          </div>
          {t.bundled && (
            <div className="line">
              <span>Auto · annual</span>
              <strong>{usd(c.row.companion)}</strong>
            </div>
          )}
          {c.row.other > 0 && (
            <div className="line">
              <span>Other policies</span>
              <strong>{usd(c.row.other)}</strong>
            </div>
          )}
          <div className="line total">
            <span>Household</span>
            <strong>{usd(c.row.total)}</strong>
          </div>
          {o !== renewal && o !== prior && (
            <div
              className={
                "explain " +
                (issue ? "warning" : (active.household ?? 0) < 0 ? "more" : "")
              }
            >
              <b>
                {active.differences.length
                  ? "Coverage changed"
                  : issue
                    ? "Check open items"
                    : active.household === 0
                      ? "No price change"
                      : delta(active.household) + " per year"}
              </b>
              <p>
                {active.priceDelta !== null
                  ? t.product + " costs " + delta(active.priceDelta) + ". "
                  : ""}
                {t.bundled && renewal && active.row.companion !== null
                  ? "Auto costs " +
                    delta(
                      impact(cost(t, renewal).companion, active.row.companion),
                    ) +
                    ". "
                  : ""}
                {t.bundled &&
                active.row.companion === null &&
                active.priceDelta !== null &&
                active.priceDelta > 0
                  ? "An annual bundle loss of " +
                    usd(active.priceDelta) +
                    " erases the primary difference. "
                  : ""}
                {active.household !== null &&
                active.first !== null &&
                active.household !== active.first
                  ? "First year · " + delta(active.first) + ". "
                  : ""}
                {issue
                  ? "The difference is unverified."
                  : "Projection on reviewed terms."}
              </p>
            </div>
          )}
          {o === renewal && prior && (
            <p>
              Primary premium vs. last year ·{" "}
              {delta(impact(cost(t, prior).main, active.row.main))}{" "}
              {compare(t, o, prior).percent != null
                ? "(" + compare(t, o, prior).percent + "%)"
                : ""}
            </p>
          )}
          <button className="primary wide" onClick={ask}>
            Draft questions
            <ArrowRight />
          </button>
        </aside>
      </div>
      <section className="panel compare">
        <div className="bar">
          <div>
            <h2>Compare the details</h2>
            <p>
              {o.name} · {o.role}
            </p>
          </div>
          <label>
            Compare against
            <select
              value={baseline?.id || ""}
              onChange={(e) => B(e.target.value)}
            >
              {!baseline && <option value="">Select baseline</option>}
              {t.offers
                .filter((v) => v !== o)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <div className="metrics">
          {[
            ["First-year cost", usd(c.row.first)],
            ["First-year difference", showDetails ? delta(c.first) : "—"],
            [
              "Paid difference",
              c.realized != null ? delta(c.realized) : "Unverified",
            ],
          ].map(([n, v]) => (
            <div key={n}>
              <small>{n}</small>
              <b>{v}</b>
            </div>
          ))}
        </div>
        {!!c.issues.length && (
          <p className="alert">
            {c.issues.join(" · ")}
            {c.unresolved.length > 0
              ? " · " + c.unresolved.length + " terms need confirmation"
              : ""}
          </p>
        )}
        {c.differences.length > 0 && (
          <p>
            Different terms · {c.differences.map((k) => labels[k]).join(", ")}
          </p>
        )}
        <div className="bar">
          <h3>Policy terms</h3>
          <button className="link" onClick={() => A(!all)}>
            {all ? "Changes only" : "Show all fields"}
          </button>
        </div>
        <div className="fieldrow headings">
          <span>Field</span>
          <span>{baseline?.name || "No baseline"}</span>
          <span>{o.name}</span>
        </div>
        {(all ? list : changes).map((k) => (
          <div className="fieldrow" key={k}>
            <strong>{labels[k]}</strong>
            {[baseline, o].map((v, i) => (
              <div key={i}>
                {v ? shown(v, k) : "—"}
                {v?.fields[k] && (
                  <small>
                    {!known(v, k) ? "Check · " : ""}
                    {v.fields[k].method}
                    {v.fields[k].page ? " · p. " + v.fields[k].page : ""}
                  </small>
                )}
              </div>
            ))}
          </div>
        ))}
        {!all && !changes.length && (
          <p>No differences found among reviewed fields.</p>
        )}
        <details>
          <summary>How this price was calculated</summary>
          <p>
            Full term with fees and verified credits · {usd(c.row.termCost)}.
            Annualized primary · {usd(c.row.main)}. Other related policies ·{" "}
            {usd(c.row.other)}. One-time net cost · {usd(c.row.once)}.{" "}
            {read(o, "schedule")
              ? "Scheduled payments · " + read(o, "schedule")
              : ""}{" "}
            Positive differences mean the selected cost is lower than the
            baseline.
          </p>
        </details>
      </section>
      {showEvent && (
        <section className="panel">
          <h2>Deductible illustration</h2>
          <p>
            Hypothetical single covered loss. This estimates the deductible
            portion only. Check exclusions, schedules and prior hurricane losses
            with your agent.
          </p>
          <div className="formgrid">
            <label>
              Event
              <select value={event} onChange={(e) => V(e.target.value)}>
                <option value="hurricane">Hurricane</option>
                <option value="aop">Other covered event</option>
                <option value="none">No event</option>
              </select>
            </label>
            <label>
              Covered amount ($)
              <input
                inputMode="decimal"
                value={loss}
                onChange={(e) => L(e.target.value)}
              />
            </label>
          </div>
          {[baseline, o]
            .filter((v): v is Offer => !!v)
            .map((v) => (
              <div className="line" key={v.id}>
                <b>{v.name}</b>
                <span>
                  {event === "hurricane"
                    ? "Stated deductible " +
                      usd(compare(t, v).deductible) +
                      " · "
                    : ""}
                  Illustration{" "}
                  {event === "none"
                    ? "$0"
                    : usd(illustration(v, amount(loss), event))}
                </span>
              </div>
            ))}
          <small>
            Missing base, trigger or prior storm information can prevent an
            illustration. Annual costs exclude these scenarios.
          </small>
          <details>
            <summary>Florida wind mitigation review</summary>
            <p>
              Check form OIR-B1-1802, inspection date, material changes and
              documented features. The April 2026 revision applies to
              inspections from April 1, 2026. Older forms may still be valid.
              Ask a licensed agent to confirm any credit.
            </p>
            <p>
              {read(o, "inspection") && iso(read(o, "inspection"))
                ? (read(o, "inspection") >= "2026-04-01"
                    ? "Check for the April 2026 form. "
                    : "Earlier inspection. Check validity. ") +
                  (Number(today().slice(0, 4)) -
                    Number(read(o, "inspection").slice(0, 4)) >=
                  5
                    ? "Verify the five-year window. "
                    : "")
                : "Inspection date unconfirmed. "}
              {read(o, "windcredit")
                ? "Credit as entered · " + read(o, "windcredit")
                : "Confirm whether wind credits are included."}
            </p>
          </details>
        </section>
      )}
    </>
  );
}
function Versions({
  t,
  select,
  edit,
  revise,
}: {
  t: Case;
  select: (id: string) => void;
  edit: (o: Offer) => void;
  revise: (o: Offer) => void;
}) {
  return (
    <section className="panel">
      <h2>Documents and revisions</h2>
      <p>
        Attach a document to a version or create a revision to preserve its
        earlier terms. An attached reply does not confirm a new price.
      </p>
      {t.offers.map((o) => (
        <article className="version" key={o.id}>
          <div className="bar">
            <div>
              <span className="kicker">{o.role}</span>
              <h3>{o.name}</h3>
            </div>
            <b>{usd(cost(t, o).total)} / year</b>
          </div>
          <p>
            {o.parent
              ? "Revises " +
                t.offers.find((v) => v.id === o.parent)?.name +
                " · "
              : ""}
            {o.docs.length} document(s) · {Object.keys(o.fields).length} fields
            · {o.written ? "Written price checked" : "Price needs confirmation"}
          </p>
          {o.docs.map((d) => (
            <small key={d.hash}>
              {d.kind} · {d.pages} pages · {d.hash.slice(0, 8)} ·{" "}
              {d.added.slice(0, 10)}
            </small>
          ))}
          {o.parent && (
            <small>
              Changes from parent ·{" "}
              {compare(
                t,
                o,
                t.offers.find((v) => v.id === o.parent),
              )
                .differences.map((k) => labels[k])
                .join(", ") || "No verified term changes"}
            </small>
          )}
          <div className="buttons">
            <button onClick={() => edit(o)}>Review documents</button>
            <button onClick={() => revise(o)}>Add revision</button>
            <button className="link" onClick={() => select(o.id)}>
              Compare
              <ArrowRight />
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}

function App() {
  const [t, T] = useState<Case>(demo),
    [selected, S] = useState("case3"),
    [tab, P] = useState(0),
    [step, setStep] = useState(0),
    [tour, setTour] = useState(0),
    [editing, E] = useState<Offer>(),
    [modal, M] = useState(""),
    [dirty, D] = useState(false),
    [error, H] = useState("");
  const active = t.offers.find((o) => o.id === selected) || t.offers[0];
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty || editing) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, editing]);
  const go = (i: number) => {
    P(i);
    E(undefined);
    M("");
    H("");
    window.scrollTo(0, 0);
  };
  const save = (v: Case) => {
    const r = schema.safeParse(v);
    if (!r.success) {
      H("Could not save. Check unique baselines and case limits.");
      return false;
    }
    T(r.data);
    D(true);
    H("");
    return true;
  };
  const replace = (x: Case, create = false) => {
    if (
      dirty &&
      !confirm(
        "Replace this working case? Save an encrypted backup first if you want to keep it.",
      )
    )
      return;
    T(x);
    D(false);
    S(x.demo ? "case3" : x.offers[0]?.id || "");
    go(0);
    if (create) E(blank());
  };
  function edit(o: Offer) {
    E(o);
    M("");
    window.scrollTo(0, 0);
  }
  function add(role: Offer["role"], parent = active) {
    if (t.offers.length >= 60) {
      H("This case has 60 versions. Export it before starting a new one.");
      return;
    }
    const o = blank(role);
    if (["Revision", "Issued", "Payment"].includes(role) && parent) {
      o.parent = parent.id;
      o.name = (role + " · " + parent.name).slice(0, 50);
      o.fields = structuredClone(parent.fields);
      for (const f of Object.values(o.fields)) f.confirmed = false;
      delete o.fields.paid;
      delete o.fields.period;
    }
    edit(o);
  }
  function finish(o: Offer) {
    const opts = t.offers.some((v) => v.id === o.id)
      ? t.offers.map((v) => (v.id === o.id ? o : v))
      : [...t.offers, o];
    if (save({ ...t, offers: opts })) {
      S(o.id);
      go(0);
    }
  }
  const guide = [
    [
      "Compare the household",
      "The fictional outside offer looks $420 cheaper per year. Its hurricane deductible rises from 2% to 5% of $500,000. That’s $15,000 more deductible exposure.",
    ],
    [
      "Ask for matching terms",
      "The revised offer cuts home premiums by $150, but adds $90 per six-month auto term. At the same auto rate for the next term, the household pays $30 more per year.",
    ],
    [
      "Check what you actually pay",
      "The revised renewal is $200 lower on the reviewed terms. Check fees and credits under Savings before counting any benefit. Track actual payments only after checking written records.",
    ],
  ];
  const nav = [
    ["Comparison", Scale],
    ["Documents", Files],
    ["Ask & track", MessageSquareText],
    ["Savings", PiggyBank],
  ] as const;
  return (
    <>
      <header>
        <div className="wrap top">
          <div className="logo">
            <span>
              <ShieldCheck />
            </span>
            DepthFirst
          </div>
          <nav>
            {nav.map(([n, I], i) => (
              <button
                disabled={!!editing}
                key={n}
                aria-current={tab === i && !editing ? "page" : undefined}
                onClick={() => {
                  setStep(0);
                  go(i);
                }}
              >
                <I />
                {n}
              </button>
            ))}
          </nav>
          <div className="buttons">
            <button className="link" onClick={() => M("Toolkit")}>
              <BookOpen />
              Toolkit
            </button>
            <button
              disabled={!!editing}
              onClick={() => M("Export and restore")}
            >
              <Download />
              Export
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {error && <p role="alert">{error}</p>}
        {editing ? (
          <>
            {t.demo && (
              <div className="alert">
                You’re editing a fictional example. Start a new review for real
                documents.
              </div>
            )}
            <Editor
              key={editing.id}
              t={t}
              initial={editing}
              cancel={() => go(0)}
              save={finish}
            />
          </>
        ) : (
          <>
            {tab === 0 && (
              <section className="hero">
                <House />
                <div className="intro">
                  <div className="kicker">
                    <LockKeyhole />
                    Private • on this device
                  </div>
                  <h1>
                    Insurance Renewal
                    <br />
                    Negotiator
                  </h1>
                  <p>
                    See what changed, compare household costs and ask your agent
                    for matching terms.
                  </p>
                  <div className="buttons">
                    <button
                      className="primary"
                      onClick={() => M("Start a review")}
                    >
                      <FileUp />
                      {t.demo ? "Review my renewal" : "New review"}
                    </button>
                    <button onClick={() => M("Start a review")}>
                      Enter manually
                    </button>
                    {t.demo && (
                      <button
                        className="link tourLink"
                        onClick={() => {
                          setTour(0);
                          M("30-second tour");
                        }}
                      >
                        <Play />
                        30-second tour
                      </button>
                    )}
                  </div>
                </div>
              </section>
            )}
            <div className="bar casehead">
              <div>
                <div className="caseTitle">
                  <h2>{t.title}</h2>
                  {t.demo && <span className="tag">Fictional example</span>}
                </div>
                <small>
                  {t.state} · {t.product}
                  {t.bundled ? " and auto" : ""} · {t.offers.length} versions
                </small>
              </div>
              <div className="buttons">
                <button className="link" onClick={() => replace(demo())}>
                  <RotateCcw />
                  {t.demo ? "Reset example" : "Try Florida example"}
                </button>
                <button onClick={() => M("Case settings")}>
                  <SlidersHorizontal />
                  Settings
                </button>
                {active && (
                  <button onClick={() => M("Add a version")}>
                    <Plus />
                    Add version
                  </button>
                )}
              </div>
            </div>
            {!active ? (
              <section className="panel empty">
                <FileText />
                <h2>Start with a renewal notice</h2>
                <p>Upload a document or enter just the numbers you have.</p>
                <button className="primary" onClick={() => add("Renewal")}>
                  Add renewal
                </button>
              </section>
            ) : (
              <>
                {tab === 0 && (
                  <Summary
                    key={active.id}
                    t={t}
                    o={active}
                    select={S}
                    edit={() => edit(active)}
                    add={(r) => add(r)}
                    ask={() => go(2)}
                  />
                )}
                {tab === 0 && (
                  <div className="panel jump">
                    <div>
                      <h3>Build your renewal plan</h3>
                      <small>
                        Check discounts, compare switching costs and practice
                        your request.
                      </small>
                    </div>
                    <div className="buttons">
                      {t.state === "FL" &&
                        ["Auto", "Home"].includes(t.product) && (
                          <button
                            onClick={() => {
                              setStep(0);
                              go(3);
                            }}
                          >
                            <ChartNoAxesCombined /> Live Florida rates
                          </button>
                        )}
                      <button
                        onClick={() => {
                          setStep(1);
                          go(3);
                        }}
                      >
                        Check discounts <ArrowRight />
                      </button>
                    </div>
                  </div>
                )}
                {tab === 3 && (
                  <Savings
                    t={t}
                    o={active}
                    start={step}
                    select={S}
                    edit={edit}
                    save={save}
                  />
                )}
                {tab === 1 && (
                  <Versions
                    t={t}
                    select={(id) => {
                      S(id);
                      go(0);
                    }}
                    edit={edit}
                    revise={(o) => add("Revision", o)}
                  />
                )}
                {tab === 2 && (
                  <>
                    <label className="switch">
                      Version
                      <select
                        value={active.id}
                        onChange={(e) => S(e.target.value)}
                      >
                        {t.offers.map((o) => (
                          <option value={o.id} key={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Track
                      key={active.id}
                      o={active}
                      t={t}
                      save={save}
                      revise={() => add("Revision")}
                    />
                  </>
                )}
              </>
            )}
          </>
        )}
        <footer>
          <div>
            <b>
              <LockKeyhole /> v1.1 · Document processing stays in this tab.
            </b>{" "}
            Save a backup before leaving. Hosting may log ordinary page visits.
            Consult a licensed professional about coverage. No sales, policy
            changes or claims services.
          </div>
          <div className="buttons">
            <a href={repo} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
            <button
              disabled={!!editing}
              className="link"
              onClick={() => replace(fresh())}
            >
              <Trash2 /> Clear case
            </button>
          </div>
        </footer>
      </main>
      {modal && (
        <Modal title={modal} close={() => M("")}>
          {modal === "30-second tour" ? (
            <div className="tour">
              <small>Fictional household · {tour + 1} / 3</small>
              <h3>{guide[tour][0]}</h3>
              <p>{guide[tour][1]}</p>
              <div className="buttons">
                {tour > 0 && (
                  <button onClick={() => setTour(tour - 1)}>Back</button>
                )}
                <button
                  className="primary"
                  onClick={() => {
                    if (tour < 2) setTour(tour + 1);
                    else {
                      S("case4");
                      setStep(2);
                      go(3);
                    }
                  }}
                >
                  {tour === 2 ? "Try switching costs" : "Next step"}{" "}
                  <ArrowRight />
                </button>
              </div>
            </div>
          ) : modal === "Toolkit" ? (
            <Toolkit />
          ) : modal === "Export and restore" ? (
            <Exports t={t} o={active} replace={(x) => replace(x)} />
          ) : modal === "Add a version" ? (
            <div className="stack">
              {(
                [
                  "Previous",
                  "Renewal",
                  "Alternative",
                  "Revision",
                  "Issued",
                  "Payment",
                ] as const
              ).map((r) => (
                <button
                  key={r}
                  disabled={
                    (["Previous", "Renewal"].includes(r) &&
                      t.offers.some((x) => x.role === r)) ||
                    (r === "Alternative" &&
                      t.offers.filter((o) => o.role === r).length >= 5)
                  }
                  onClick={() => add(r)}
                >
                  {r}
                  {["Revision", "Issued", "Payment"].includes(r)
                    ? " of " + active.name
                    : ""}
                  <ChevronRight />
                </button>
              ))}
              <p>
                Revisions copy prior fields for review. Reconfirm them against
                the updated document.
              </p>
            </div>
          ) : (
            <Settings
              creating={modal === "Start a review"}
              init={modal === "Start a review" ? fresh() : t}
              done={(x) => {
                if (modal === "Start a review") replace(x, true);
                else if (save(x)) M("");
              }}
            />
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
