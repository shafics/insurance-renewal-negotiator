import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  X,
  Download,
  Copy,
  Calendar,
  BookOpen,
  LockKeyhole,
} from "lucide-react";
import {
  type Case,
  type Offer,
  labels,
  dollars,
  read,
  states,
  today,
  compare,
} from "./core.ts";
import {
  backup,
  restore,
  sheet,
  createPDF,
  reminders,
  requestText,
  questionKeys,
} from "./outputs.ts";
import { renewalDate } from "./plan.ts";
export const root = "/skills/insurance/";
export const repo = "https://github.com/shafics/insurance-renewal-negotiator";
export function download(
  file: string,
  content: string | Uint8Array,
  mime = "text/plain",
) {
  const a = document.createElement("a"),
    u = URL.createObjectURL(
      new Blob(
        [typeof content === "string" ? content : content.slice().buffer],
        { type: mime },
      ),
    );
  a.href = u;
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 10000);
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current!,
      prev = document.activeElement;
    d.showModal();
    return () => {
      d.close();
      if (prev instanceof HTMLElement) prev.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        dialog.current?.close();
        close();
      }}
    >
      <div className="bar">
        <h2>{title}</h2>
        <button aria-label="Close" className="link" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Exports({
  t,
  o,
  replace,
}: {
  t: Case;
  o?: Offer;
  replace: (t: Case) => void;
}) {
  const [pass, W] = useState(""),
    [info, I] = useState(""),
    [when, WDate] = useState(o ? renewalDate(o) : ""),
    [days, S] = useState([60, 30, 15]),
    [working, B] = useState(false);
  const run = async (f: () => Promise<void> | void) => {
    B(true);
    I("");
    try {
      await f();
      I("Ready. Check your downloads.");
    } catch {
      I("Could not complete this action. Check the file, passphrase or dates.");
    } finally {
      B(false);
    }
  };
  return (
    <>
      <p>
        The summary uses version numbers and omits names, notes and source text.
        Prices and dates can still identify your situation.
      </p>
      <details>
        <summary>Preview comparison</summary>
        <pre>{sheet(t)}</pre>
      </details>
      <div className="buttons">
        <button
          onClick={() =>
            run(async () =>
              download("comparison.pdf", await createPDF(t), "application/pdf"),
            )
          }
          disabled={!o || working}
        >
          Download PDF
        </button>
        <button
          onClick={() => download("comparison.csv", sheet(t), "text/csv")}
          disabled={!o}
        >
          Download CSV
        </button>
      </div>
      {o && (
        <details>
          <summary>Calendar reminders</summary>
          <label>
            Renewal or decision date
            <input
              type="date"
              value={when}
              onChange={(e) => WDate(e.target.value)}
            />
          </label>
          <p>
            Check the date against your notice. Import this file into your
            calendar to enable alerts. Past dates may be skipped by your
            calendar.
          </p>
          <div className="buttons">
            {[60, 30, 15, 7].map((n) => (
              <label key={n} className="check">
                <input
                  type="checkbox"
                  checked={days.includes(n)}
                  onChange={() =>
                    S(
                      days.includes(n)
                        ? days.filter((x) => x !== n)
                        : [...days, n],
                    )
                  }
                />
                {n} days
              </label>
            ))}
          </div>
          <button
            disabled={!days.length || !when}
            onClick={() =>
              run(() =>
                download(
                  "renewal.ics",
                  reminders(o, days, new Date(), when),
                  "text/calendar",
                ),
              )
            }
          >
            <Calendar />
            Download ICS
          </button>
        </details>
      )}
      <hr />
      <h3>
        <LockKeyhole /> Private backup
      </h3>
      <p>
        Encrypted locally. Includes extracted snippets, corrections and replies.
        Original PDFs and page text are omitted. Reattach originals for full
        evidence. Lost passphrases cannot be recovered.
      </p>
      <label>
        Passphrase · 12+ characters
        <input
          type="password"
          autoComplete="new-password"
          value={pass}
          onChange={(e) => W(e.target.value)}
        />
      </label>
      <button
        className="primary wide"
        disabled={!o || pass.length < 12 || working}
        onClick={() =>
          run(async () =>
            download(
              "renewal.lock",
              await backup(t, pass),
              "application/octet-stream",
            ),
          )
        }
      >
        Save encrypted case
      </button>
      <label>
        Restore encrypted case
        <input
          type="file"
          accept=".lock"
          disabled={working || pass.length < 12}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f)
              run(async () => {
                if (f.size > 12000000) throw Error();
                replace(await restore(await f.text(), pass));
              });
          }}
        />
      </label>
      <p role="status">{info}</p>
    </>
  );
}
export function Toolkit() {
  const [install, show] = useState("");
  const command =
    "npx skills add shafics/insurance-renewal-negotiator --skill insurance-renewal-negotiator";
  return (
    <>
      <p>
        Download the workflow for a compatible AI host or run the calculator
        offline. Sending a file to another assistant uses that service’s privacy
        settings.
      </p>
      <details>
        <summary>Install the agent</summary>
        <p>
          Download the agent ZIP and extract its folder into your host’s project
          skills directory. Review SKILL.md before using it. For compatible
          hosts, the optional skills CLI can install it from GitHub.
        </p>
        <pre>{command}</pre>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(command);
              show("Installation command copied.");
            } catch {
              show("Select and copy the command above.");
            }
          }}
        >
          Copy install command
        </button>
        <small role="status">{install}</small>
        <p>
          For ChatGPT or another host without an installer, use the universal
          prompt below. Keep original policies out of external chats.
        </p>
      </details>
      <div className="assets">
        {[
          ["insurance-renewal-negotiator.zip", "Agent skill"],
          ["source.zip", "Source and tests"],
          ["universal-prompt.md", "Universal prompt"],
          ["example.pdf", "Example comparison"],
          ["sample-policy.pdf", "Sample input PDF"],
          ["SHA256SUMS.txt", "File checksums"],
          ["licenses.txt", "Licenses"],
        ].map(([name, label]) => (
          <a key={name} href={root + name} download={name}>
            <Download />
            {label}
          </a>
        ))}
        <a href={repo} rel="noreferrer" target="_blank">
          <BookOpen />
          GitHub repository ↗
        </a>
      </div>
      <hr />
      <h3>DepthFirst skills</h3>
      <div className="assets">
        <a href="/skills/offers" target="_blank" rel="noreferrer">
          Job Offer Negotiator ↗
        </a>
        <a href="/skills/travel" target="_blank" rel="noreferrer">
          Travel Savings Agent ↗
        </a>
      </div>
      <hr />
      <h3>Florida resources</h3>
      <p>
        County examples are historical context only. Sarasota averaged $3,457
        including wind for homeowners as of March 31, 2026. Your price depends
        on the property and terms.
      </p>
      <div className="assets">
        {[
          [
            "Florida county data",
            "https://floir.gov/docs-sf/default-source/property-and-casualty/stability-unit-reports/july-2026-isu-report.pdf#page=21",
          ],
          ["CHOICES · home", "https://choices.floir.gov/pandc/homeowners/"],
          ["CHOICES · auto", "https://choices.floir.gov/pandc/auto"],
          [
            "Wind inspections",
            "https://www.myfloridacfo.com/division/consumers/storm/mitigation-notices-inspections-and-forms",
          ],
          [
            "Hurricane deductibles",
            "https://www.myfloridacfo.com/division/consumers/consumerprotections/floridashurricanedeductible",
          ],
          ["Find a Florida agent", "https://www.fmap.org/consumers"],
        ].map(([n, u]) => (
          <a key={n} href={u} target="_blank" rel="noreferrer">
            {n} ↗
          </a>
        ))}
      </div>
      <p>
        Opening links contacts external sites. Prices, terms and availability
        can change.
      </p>
    </>
  );
}
export function Track({
  o,
  t,
  save,
  revise,
}: {
  o: Offer;
  t: Case;
  save: (t: Case) => void;
  revise: () => void;
}) {
  const [es, S] = useState(false),
    [follow, F] = useState(false),
    [key, K] = useState("premium"),
    [status, H] = useState<(typeof states)[number]>("Asked"),
    [msg, M] = useState(""),
    [copy, Y] = useState(""),
    [edit, D] = useState<string>();
  const ks = questionKeys(t, o),
    body = edit ?? requestText(t, o, es, follow);
  const history = t.log.filter((e) => e.offer === o.id);
  return (
    <div className="layout tracking">
      <section className="panel">
        <div className="bar">
          <h2>Ask for matching terms</h2>
          <select
            aria-label="Draft language"
            className="compact"
            value={es ? "es" : "en"}
            onChange={(e) => {
              S(e.target.value === "es");
              D(undefined);
            }}
          >
            <option value="en">English</option>
            <option value="es">Español</option>
          </select>
        </div>
        <p>
          Review the draft before sharing it yourself. No message is sent here.
        </p>
        <div className="seg">
          {["Initial request", "Follow-up"].map((v, i) => (
            <button
              key={v}
              aria-pressed={follow === !!i}
              onClick={() => {
                F(!!i);
                D(undefined);
              }}
            >
              {v}
            </button>
          ))}
        </div>
        <textarea
          className="draft"
          aria-label="Editable request"
          rows={14}
          value={body}
          onChange={(e) => D(e.target.value)}
        />
        <div className="buttons">
          <button
            className="primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(body);
                Y("Copied");
              } catch {
                Y("Select the draft and copy it.");
              }
            }}
          >
            <Copy />
            {copy || "Copy draft"}
          </button>
          <button onClick={() => download("request.txt", body)}>
            Save text
          </button>
          <button className="link" onClick={() => D(undefined)}>
            Reset draft
          </button>
        </div>
        <h3>Questions to check</h3>
        {ks.map((k) => (
          <div className="line" key={k}>
            <span>{labels[k]}</span>
            <small>
              {history.filter((e) => e.key === k).at(-1)?.status ?? "Open"}
            </small>
          </div>
        ))}
      </section>
      <aside>
        <section className="panel">
          <h2>Record a reply</h2>
          <p>
            A message can resolve a question. Only a reviewed document can
            update a written price.
          </p>
          <label>
            Question
            <select value={key} onChange={(e) => K(e.target.value)}>
              {Array.from(new Set([...ks, ...Object.keys(o.fields)])).map(
                (k) => (
                  <option key={k} value={k}>
                    {labels[k]}
                  </option>
                ),
              )}
            </select>
          </label>
          <label>
            Status
            <select
              value={status}
              onChange={(e) => H(e.target.value as typeof status)}
            >
              {states.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Reply or note
            <textarea
              rows={4}
              value={msg}
              maxLength={3000}
              placeholder="Omit personal identifiers"
              onChange={(e) => M(e.target.value)}
            />
          </label>
          <button
            disabled={!msg.trim() || t.log.length >= 500}
            className="wide primary"
            onClick={() => {
              save({
                ...t,
                log: [
                  ...t.log,
                  { key, offer: o.id, when: today(), message: msg, status },
                ],
              });
              M("");
              D(undefined);
            }}
          >
            Record update
          </button>
          <button className="wide" onClick={revise}>
            Add a revised quote
          </button>
        </section>
        <section className="panel">
          <h3>Activity</h3>
          {!history.length && <p>No updates yet.</p>}
          {history
            .slice()
            .reverse()
            .map((e, i) => (
              <div className="note" key={i}>
                <small>
                  {e.when} · {e.status}
                </small>
                <b>{labels[e.key]}</b>
                <p>{e.message}</p>
              </div>
            ))}
        </section>
      </aside>
    </div>
  );
}
