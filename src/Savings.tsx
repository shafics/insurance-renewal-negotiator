import { useEffect, useState, useRef } from "react";
import {
  ChartNoAxesCombined,
  BadgeCheck,
  Calculator,
  MessagesSquare,
  CalendarDays,
  PiggyBank,
  ArrowRight,
  Download,
  RefreshCw,
  ChevronRight,
  LockKeyhole,
} from "lucide-react";
import {
  type Case,
  type Offer,
  compare,
  labels,
  read,
  manual,
  raw,
  dollars,
  amount,
  today,
  iso,
  deductible,
} from "./core.ts";
import {
  choices,
  summaryRates,
  type Rate,
  quoteDraft,
  findings,
  switchKeys,
  switching,
  roofScenarios,
  renewalDate,
  savedText,
  game,
} from "./plan.ts";
import counties from "./counties.json";
import local from "./sarasota-samples.json";
import { download, root } from "./Tools.tsx";
import { reminders, csv } from "./outputs.ts";
type Props = { t: Case; o: Offer };
const diff = (v: number) =>
  v === 0 ? "No change" : dollars(Math.abs(v)) + (v > 0 ? " less" : " more");
const helpURL =
  "https://www.myfloridacfo.com/division/consumers/storm/mitigation-notices-inspections-and-forms";
function Draft({ initial }: { initial: string }) {
  const [text, set] = useState(initial),
    [msg, M] = useState("");
  return (
    <div className="request">
      <label>
        Editable draft
        <textarea
          rows={8}
          value={text}
          onChange={(e) => {
            set(e.target.value);
            M("");
          }}
        />
      </label>
      <div className="buttons">
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              M("Copied");
            } catch {
              M("Select the draft and copy manually.");
            }
          }}
        >
          Copy request
        </button>
        <button onClick={() => download("insurance-request.txt", text)}>
          Save request
        </button>
        <small role="status">{msg}</small>
      </div>
      <small>Review before sharing. No messages are sent.</small>
    </div>
  );
}
function Market({ t, o }: Props) {
  const fl = t.state === "FL" && ["Home", "Auto"].includes(t.product);
  const [county, C] = useState(t.demo ? "Sarasota" : ""),
    [profile, P] = useState(t.product === "Auto" ? "3" : "6"),
    [result, R] = useState<{ rows: Rate[]; time: string; offline: boolean }>(),
    [loading, L] = useState(false),
    [msg, M] = useState(""),
    [picked, S] = useState<string[]>([]),
    [carrier, A] = useState(""),
    [checks, D] = useState(true);
  const inflight = useRef<AbortController | null>(null);
  useEffect(() => () => inflight.current?.abort(), []);
  function clear() {
    M("");
    S([]);
    A("");
    R(undefined);
  }
  const home = Number(profile) > 3;
  const url = home
    ? "https://choices.floir.gov/pandc/homeowners/"
    : "https://choices.floir.gov/pandc/auto";
  async function lookup() {
    clear();
    L(true);
    const signal = (inflight.current = new AbortController()).signal;
    try {
      const res = await fetch(
        root + "market?" + new URLSearchParams({ county, profile }),
        {
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: AbortSignal.any([signal, AbortSignal.timeout(13000)]),
        },
      );
      if (!res.ok) throw Error();
      const d = await res.json();
      if (
        d.county !== county ||
        d.profile !== profile ||
        !Number.isFinite(Date.parse(d.asOf)) ||
        !Array.isArray(d.rows) ||
        !d.rows.length ||
        d.rows.length > 500 ||
        !d.rows.every(
          (r: Rate) =>
            typeof r.name === "string" &&
            r.name.length <= 160 &&
            Number.isFinite(r.sample) &&
            r.sample > 0,
        )
      )
        throw Error();
      R({
        rows: d.rows,
        time: new Date(d.asOf).toLocaleString(),
        offline: false,
      });
    } catch {
      if (signal.aborted) return;
      if (county === "Sarasota") {
        M("Live lookup unavailable. Showing a saved Sarasota sample only.");
        R({
          rows: local[profile as keyof typeof local],
          time: "Dec 24, 2026",
          offline: true,
        });
      } else
        M(
          "No live results. Try again or open CHOICES below. No substitute county was used.",
        );
    } finally {
      L(false);
    }
  }
  const stats = result && summaryRates(result.rows);
  const candidates =
    result?.rows.slice().sort((a, b) => a.name.localeCompare(b.name)) || [];
  return (
    <>
      <h2>Shop for matching terms</h2>
      {fl ? (
        <>
          <p>
            Explore Florida’s public CHOICES examples. Sample premiums describe
            a fixed risk profile and never count toward your savings.
          </p>
          <div className="formgrid">
            <label>
              Florida county
              <select
                disabled={loading}
                value={county}
                onChange={(e) => {
                  C(e.target.value);
                  clear();
                }}
              >
                <option value="">Choose a county</option>
                {counties.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              Example profile
              <select
                disabled={loading}
                value={profile}
                onChange={(e) => {
                  P(e.target.value);
                  clear();
                }}
              >
                {choices.map(
                  (n, i) =>
                    (t.product === "Auto" ? i < 3 : i >= 3) && (
                      <option key={n} value={i + 1}>
                        {n}
                      </option>
                    ),
                )}
              </select>
            </label>
          </div>
          <button
            className="primary"
            disabled={!county || loading}
            onClick={lookup}
          >
            <RefreshCw />
            {loading
              ? "Checking CHOICES…"
              : result
                ? "Refresh rates"
                : "Check live rates"}
          </button>
          <small className="privacy">
            Only the county and sample number go to DepthFirst and Florida OIR
            on request. Results may be cached for 30 minutes. No case details
            are sent.
          </small>
          <div role="status">
            {msg && <p className="alert">{msg}</p>}
            {stats && result && (
              <>
                <div className="bar">
                  <h3>
                    {result.rows.length} carrier samples · {county}
                  </h3>
                  <span className="tag">
                    {result.offline ? "Saved" : "Live lookup"}
                  </span>
                </div>
                <p>
                  {home ? "Homeowners" : "Auto · all coverages example"} ·{" "}
                  {choices[Number(profile) - 1]} · retrieved {result.time}
                </p>
                <div className="metrics">
                  {[
                    ["Low", stats.low],
                    ["Median", stats.median],
                    ["High", stats.high],
                  ].map(([k, n]) => (
                    <div key={k}>
                      <small>{k}</small>
                      <b>{dollars(Number(n))}</b>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
          {stats && (
            <>
              <p>
                Shortlist up to three companies. Confirm eligibility, terms and
                availability with a licensed agent. Some carriers are omitted by
                OIR.
              </p>
              <div
                className="carrierList"
                role="group"
                aria-label="Carrier samples"
              >
                {candidates.map((r, i) => (
                  <label className="check" key={r.name + i}>
                    <input
                      type="checkbox"
                      checked={picked.includes(r.name)}
                      disabled={picked.length >= 3 && !picked.includes(r.name)}
                      onChange={() => {
                        const next = picked.includes(r.name)
                          ? picked.filter((n) => n !== r.name)
                          : [...picked, r.name];
                        S(next);
                        A(next[0] || "");
                      }}
                    />
                    <span>{r.name}</span>
                    <strong>{dollars(Math.round(r.sample * 100))}</strong>
                  </label>
                ))}
              </div>
            </>
          )}
          <a href={url} rel="noreferrer" target="_blank">
            View official sample assumptions ↗
          </a>
        </>
      ) : (
        <p>
          Live examples cover Florida home and auto. Use your state insurance
          department’s directory and send this request to a licensed agent.
        </p>
      )}
      <hr />
      <h3>Request a comparable quote</h3>
      {picked.length > 0 && (
        <label>
          Shortlisted company
          <select value={carrier} onChange={(e) => A(e.target.value)}>
            {picked.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={checks}
          onChange={(e) => D(e.target.checked)}
        />
        Include questions about unconfirmed discounts
      </label>
      <small>
        Uses reviewed numeric terms from the renewal if available. Changing
        options resets this draft.
      </small>
      <Draft
        key={carrier + checks}
        initial={quoteDraft(t, o, carrier, checks)}
      />
    </>
  );
}
function Discounts({ t, o }: Props) {
  const items = findings(t, o),
    scenarios = roofScenarios(o);
  const [picked, S] = useState(items.map((_, i) => i));
  return (
    <>
      <h2>Check for missing discounts</h2>
      <p>
        These questions reflect gaps in the selected version. Eligibility and
        dollar amounts need written confirmation.
      </p>
      {items.length === 0 && (
        <p>
          No gaps detected by these checks. Confirm credits on the declarations
          page.
        </p>
      )}
      {items.map((f, i) => (
        <label className="check gapCheck" key={i}>
          <input
            type="checkbox"
            checked={picked.includes(i)}
            onChange={() =>
              S(
                picked.includes(i)
                  ? picked.filter((n) => n !== i)
                  : [...picked, i],
              )
            }
          />
          <span>
            {f.title}
            <small>{f.reason}</small>
          </span>
        </label>
      ))}
      {t.product === "Home" && t.state === "FL" && (
        <div className="wind">
          <h3>Florida hurricane deductible</h3>
          <p>
            Basis · {dollars(amount(read(o, "base")))} &nbsp; Current ·{" "}
            {dollars(deductible(o))}
          </p>
          {scenarios.length ? (
            <>
              <div className="metrics">
                {scenarios.map((x) => (
                  <div key={x.rate}>
                    <small>{x.rate} of basis</small>
                    <b>{dollars(x.value)}</b>
                    <small>
                      {x.change === null ? "Check bounds" : diff(-x.change)}
                    </small>
                  </div>
                ))}
              </div>
              <small>
                Illustrations use the recorded minimum and maximum. Ask which
                options are offered and compare written premiums. A higher
                deductible can increase your out-of-pocket cost.
              </small>
            </>
          ) : (
            <p>
              Confirm the basis, any caps and prior hurricane losses before
              comparing illustrations.
            </p>
          )}
          <a href={helpURL} rel="noreferrer" target="_blank">
            Florida wind inspection guidance ↗
          </a>
        </div>
      )}
      <h3>Selected questions · {picked.length}</h3>
      {picked.length > 0 ? (
        <Draft
          key={picked.join("-")}
          initial={[
            "Hello,",
            "Please review the following items on my renewal.",
            ...items
              .filter((_, i) => picked.includes(i))
              .map((f) => "• " + f.ask),
            "Please confirm any changes and revised premium in writing. Thank you.",
          ].join("\n")}
        />
      ) : (
        <p>Select a question above.</p>
      )}
    </>
  );
}
function Switch({
  t,
  o,
  apply,
}: {
  t: Case;
  o: Offer;
  apply: (o: Offer) => void;
}) {
  const [v, V] = useState<Record<string, string>>(() =>
    Object.fromEntries(switchKeys.map((k) => [k, raw(o, k)])),
  );
  const s = switching(t, o, v),
    r = compare(t, o);
  if (
    o.role === "Previous" ||
    o.role === "Renewal" ||
    !t.offers.some((v) => v.role === "Renewal")
  )
    return (
      <>
        <h2>Switching costs</h2>
        <p>
          Select a competing quote or revision above. A renewal with a reviewed
          price is also required.
        </p>
      </>
    );
  const valid = switchKeys.every((k) => !v[k].trim() || amount(v[k]) !== null);
  return (
    <>
      <h2>What would switching cost?</h2>
      <p>
        Enter only amounts outside the premiums and recorded adjustments. Leave
        a field blank for zero. Skip bundle loss already included in auto or
        related costs.
      </p>
      <div className="formgrid">
        {switchKeys.map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              inputMode="decimal"
              maxLength={16}
              value={v[k]}
              placeholder="$0"
              onChange={(e) => V({ ...v, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {!valid ? (
        <p role="alert">
          Use nonnegative dollar amounts. Enter refunds as positive values.
        </p>
      ) : !s ? (
        <p className="alert">
          Check the renewal and quote dates, prices, credits and fees before
          comparing.
        </p>
      ) : (
        <div aria-live="polite">
          <div className="metrics">
            <div>
              <small>Recurring annual cost</small>
              <b>{diff(s.yearly)}</b>
            </div>
            <div>
              <small>First year vs. renewal</small>
              <b>{diff(s.first)}</b>
            </div>
            <div>
              <small>First-year total</small>
              <b>{dollars(s.total)}</b>
            </div>
          </div>
          <p>
            Net one-time difference · {dollars(s.net)}.{" "}
            {s.months === null
              ? "No recurring price advantage."
              : s.months === 0
                ? "No additional upfront cost to recover."
                : "At an even monthly rate, the additional cost is recovered in about " +
                  s.months +
                  " months."}
          </p>
          {s.yearly > 0 && s.first < 0 && (
            <p className="alert">
              The lower annual rate costs more in year one.
            </p>
          )}
          {!r.matched && (
            <p className="alert">
              Unverified scenario · {r.issues.join(" · ")}. Do not count this as
              savings.
            </p>
          )}
        </div>
      )}
      <small>
        Preview only. Applying opens the document editor for review. Saving
        there updates your comparison and clears old confirmations.
      </small>
      <button
        className="primary"
        disabled={!s || !valid}
        onClick={() => {
          const fields = { ...o.fields };
          for (const k of switchKeys) {
            if ((fields[k]?.value ?? "") === v[k]) continue;
            const old = fields[k];
            fields[k] = {
              ...manual(v[k] || "0"),
              history: old
                ? [...(old.history ?? []), old.value].slice(-100)
                : [],
            };
          }
          apply({ ...o, fields, written: false, reviewed: false });
        }}
      >
        Review these costs <ArrowRight />
      </button>
    </>
  );
}

function Practice({ t, o }: Props) {
  const rounds = game(t, o),
    [i, I] = useState(0),
    [answer, A] = useState<number>(),
    [score, S] = useState(0);
  const round = rounds[i];
  return (
    <>
      <h2>Practice the conversation</h2>
      <p>
        Three simulated replies. Choose what you would say next. Nothing leaves
        this tab.
      </p>
      {round ? (
        <>
          <div className="wind">
            <small>
              Agent · {i + 1} of {rounds.length}
            </small>
            <h3>“{round.agent}”</h3>
          </div>
          <div className="stack">
            {round.answers.map((a, j) => (
              <button
                className="answer"
                key={a}
                aria-pressed={answer === j}
                disabled={answer !== undefined}
                onClick={() => {
                  A(j);
                  if (j === round.correct) S(score + 1);
                }}
              >
                {String.fromCharCode(j + 65)}. {a}
              </button>
            ))}
          </div>
          {answer !== undefined && (
            <div role="status">
              <p>
                <strong>
                  {answer === round.correct
                    ? "Good response."
                    : "Try this approach."}
                </strong>{" "}
                {round.why}
              </p>
              {answer !== round.correct && (
                <p>Suggested reply · {round.answers[round.correct]}</p>
              )}
              <button
                className="primary"
                onClick={() => {
                  I(i + 1);
                  A(undefined);
                }}
              >
                {i === rounds.length - 1 ? "See results" : "Next reply"}{" "}
                <ArrowRight />
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <h3>
            {score} of {rounds.length} strong responses
          </h3>
          <p>
            Ask for matching terms, a documented discount review and a written
            total before making a decision.
          </p>
          <button
            onClick={() => {
              I(0);
              A(undefined);
              S(0);
            }}
          >
            Practice again
          </button>
          <Draft initial={rounds.at(-1)?.draft ?? ""} />
        </>
      )}
    </>
  );
}
function Dates({ o }: Props) {
  const [date, D] = useState(renewalDate(o)),
    [days, S] = useState([60, 30, 15]);
  const list = iso(date)
    ? [60, 30, 15].map((n, i) => ({
        n,
        when: new Date(Date.parse(date) - n * 86400000)
          .toISOString()
          .slice(0, 10),
        what: [
          "Collect comparable quotes",
          "Follow up on credits and conditions",
          "Verify written terms and start dates",
        ][i],
      }))
    : [];
  const active = list.filter((r) => days.includes(r.n) && r.when >= today());
  return (
    <>
      <h2>Renewal reminders</h2>
      <p>
        Check the target date against your notice. We suggest the next recorded
        decision, start or expiration date. Edit it for the renewal you want to
        track.
      </p>
      <label>
        Target date
        <input type="date" value={date} onChange={(e) => D(e.target.value)} />
      </label>
      {list.map(({ n, when, what }) => (
        <label key={n} className="check gapCheck">
          <input
            type="checkbox"
            disabled={when < today()}
            checked={days.includes(n) && when >= today()}
            onChange={() =>
              S(days.includes(n) ? days.filter((x) => x !== n) : [...days, n])
            }
          />
          <span>
            {n} days · {when}
            <small>
              {when < today() ? "Passed · " : ""}
              {what}
            </small>
          </span>
        </label>
      ))}
      {!active.length && (
        <p role="status">
          Choose a future date and at least one upcoming reminder.
        </p>
      )}
      <button
        className="primary"
        disabled={!active.length}
        onClick={() =>
          download(
            "insurance-reminders.ics",
            reminders(
              o,
              active.map((r) => r.n),
              new Date(),
              date,
            ),
            "text/calendar",
          )
        }
      >
        <Download />
        Save calendar reminders
      </button>
      <small>
        Import the .ics file into your calendar and enable alerts. No policy
        details are included. This site does not send reminders itself.
      </small>
    </>
  );
}
function Ledger({ t, o, save }: Props & { save: (t: Case) => boolean }) {
  const entries = t.outcomes ?? [],
    [consent, C] = useState(false),
    [proof, P] = useState(false),
    [from, F] = useState(""),
    [to, T] = useState(""),
    [before, B] = useState(""),
    [after, A] = useState(""),
    [sharing, H] = useState(false);
  const prior = amount(before),
    paid = amount(after),
    sums = entries.reduce((s, r) => [s[0] + r.before, s[1] + r.after], [0, 0]),
    text = (t.demo ? "Fictional demo · " : "") + savedText(sums[0], sums[1]);
  const datesValid = iso(from) && iso(to) && from <= to && to <= today(),
    overlap = datesValid && entries.some((r) => from <= r.to && to >= r.from);
  const ok =
    consent &&
    proof &&
    datesValid &&
    !overlap &&
    prior !== null &&
    paid !== null &&
    entries.length < 100;
  const comp = compare(t, o);
  return (
    <>
      <h2>Track actual payments</h2>
      <p>
        Record a documented renewal cost and the actual household payment
        covering the same elapsed dates. Include fees and offset any refunds.
        Exclude projected quotes.
      </p>
      {t.demo && (
        <p className="alert">
          Fictional example. Use sample figures only. Start your own review
          before entering real amounts.
        </p>
      )}
      <p>
        <LockKeyhole size={15} /> These records stay in this tab and optional
        encrypted backups. No public database, names or policy numbers.
      </p>
      {entries.length > 0 && (
        <>
          <div className="metrics">
            <div>
              <small>Comparison total</small>
              <b>{dollars(sums[0])}</b>
            </div>
            <div>
              <small>Payments</small>
              <b>{dollars(sums[1])}</b>
            </div>
            <div>
              <small>Self-reported difference</small>
              <b>{diff(sums[0] - sums[1])}</b>
            </div>
          </div>
          {entries.map((r, i) => (
            <div className="bar ledgerLine" key={r.from}>
              <span>
                {r.from} – {r.to}
                <small>
                  {dollars(r.before)} → {dollars(r.after)}
                </small>
              </span>
              <button
                onClick={() => {
                  save({ ...t, outcomes: entries.filter((_, j) => i !== j) });
                  H(false);
                }}
              >
                Remove
              </button>
            </div>
          ))}
          <div className="buttons">
            <button
              onClick={() =>
                download(
                  "payments.csv",
                  csv([
                    [
                      "From",
                      "Through",
                      "Baseline cents",
                      "Paid cents",
                      "Difference cents",
                    ],
                    ...entries.map((r) => [
                      r.from,
                      r.to,
                      r.before,
                      r.after,
                      r.before - r.after,
                    ]),
                  ]),
                  "text/csv",
                )
              }
            >
              Save payment CSV
            </button>
            <button onClick={() => H(!sharing)}>
              Preview anonymous summary
            </button>
          </div>
          {sharing && (
            <div className="wind">
              <pre>{text}</pre>
              <small>
                Amount range only. No dates or case information. Review before
                sharing.
              </small>
              <button onClick={() => download("savings-summary.txt", text)}>
                Save anonymous summary
              </button>
            </div>
          )}
          <hr />
        </>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => C(e.target.checked)}
        />
        I want to track these payments locally.
      </label>
      {consent && (
        <>
          {comp.realized !== null && (
            <p>
              Selected payment evidence · {diff(comp.realized)} for the recorded
              period. Check dates before recording.{" "}
              <button
                type="button"
                onClick={() => {
                  const renewal = t.offers.find((x) => x.role === "Renewal");
                  if (renewal) {
                    B(read(renewal, "paid"));
                    A(read(o, "paid"));
                    P(false);
                  }
                }}
              >
                Use matched payment amounts
              </button>
            </p>
          )}
          <div className="formgrid">
            <label>
              Period start
              <input
                type="date"
                value={from}
                max={today()}
                onChange={(e) => F(e.target.value)}
              />
            </label>
            <label>
              Period end
              <input
                type="date"
                value={to}
                max={today()}
                onChange={(e) => T(e.target.value)}
              />
            </label>
            <label>
              Documented baseline
              <input
                inputMode="decimal"
                maxLength={16}
                value={before}
                onChange={(e) => B(e.target.value)}
              />
            </label>
            <label>
              Actual paid
              <input
                inputMode="decimal"
                maxLength={16}
                value={after}
                onChange={(e) => A(e.target.value)}
              />
            </label>
          </div>
          {overlap && (
            <p role="alert">That period overlaps an existing record.</p>
          )}
          {from && to && !datesValid && (
            <p role="alert">Use a completed period in chronological order.</p>
          )}
          {((before && prior === null) || (after && paid === null)) && (
            <p role="alert">
              Use nonnegative dollar amounts with up to two decimals.
            </p>
          )}
          <label className="check">
            <input
              type="checkbox"
              checked={proof}
              onChange={(e) => P(e.target.checked)}
            />
            I checked the same dates and comparable coverage against my payment
            records.
          </label>
          <button
            className="primary"
            disabled={!ok}
            onClick={() => {
              if (
                ok &&
                save({
                  ...t,
                  outcomes: [
                    ...entries,
                    { from, to, before: prior, after: paid, attested: true },
                  ],
                })
              ) {
                F("");
                T("");
                B("");
                A("");
                P(false);
                H(false);
              }
            }}
          >
            Record payment
          </button>
          <small>
            Self-reported. DepthFirst cannot verify payment records.
          </small>
        </>
      )}
    </>
  );
}
const tools = [
  ["Market rates", ChartNoAxesCombined],
  ["Discounts", BadgeCheck],
  ["Switching costs", Calculator],
  ["Practice", MessagesSquare],
  ["Reminders", CalendarDays],
  ["Payments", PiggyBank],
] as const;
export function Savings({
  t,
  o,
  select,
  edit,
  save,
  start,
}: Props & {
  select: (id: string) => void;
  edit: (o: Offer) => void;
  save: (t: Case) => boolean;
  start: number;
}) {
  const [step, S] = useState(start);
  return (
    <div className="planner">
      <aside className="panel planMenu">
        <label>
          Review version
          <select value={o.id} onChange={(e) => select(e.target.value)}>
            {t.offers.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </label>
        <div className="planButtons">
          {tools.map(([name, I], i) => (
            <button key={name} aria-pressed={step === i} onClick={() => S(i)}>
              <I />
              {name}
              <ChevronRight />
            </button>
          ))}
        </div>
        <small>
          Drafts and previews reset when you switch tools or versions.
        </small>
      </aside>
      <section className="panel task" key={o.id + ":" + step}>
        {step === 0 ? (
          <Market t={t} o={o} />
        ) : step === 1 ? (
          <Discounts t={t} o={o} />
        ) : step === 2 ? (
          <Switch t={t} o={o} apply={edit} />
        ) : step === 3 ? (
          <Practice t={t} o={o} />
        ) : step === 4 ? (
          <Dates t={t} o={o} />
        ) : (
          <Ledger t={t} o={o} save={save} />
        )}
      </section>
    </div>
  );
}
