import { readFileSync } from "node:fs";
import { demo, schema, report, compare, dollars } from "./core.ts";
import { findings, roofScenarios, renewalDate } from "./plan.ts";
import { requestText } from "./outputs.ts";
try {
  const args = process.argv.slice(2);
  const get = (key: string) => args[args.indexOf(key) + 1];
  if (!args.includes("--demo") && !args.includes("--input")) throw Error();
  const data = args.includes("--demo")
    ? demo()
    : JSON.parse(
        readFileSync(get("--input") === "-" ? 0 : get("--input"), "utf8"),
      );
  const t = schema.parse(data);
  if (!t.offers.length) throw Error();
  const result = report(t);
  const offer = t.offers.at(-1)!;
  if (args.includes("--format") && get("--format") === "text") {
    console.log(
      result
        .map(
          (r) =>
            `V${r.version} ${r.role}   ${dollars(r.row.total)} projected   ${r.issues.join(", ") || (r.role === "Previous" ? "Historical" : r.role === "Renewal" ? "Baseline" : "Matched on reviewed terms")}`,
        )
        .join("\n"),
    );
    console.log(
      "First-year household cost · " + dollars(result.at(-1)!.row.first),
    );
    for (const gap of findings(t, offer))
      console.log(gap.title + " · " + gap.ask);
    console.log(requestText(t, offer, args.includes("--es"), false));
  } else
    console.log(
      JSON.stringify(
        {
          unit: "USD cents",
          versions: result,
          review: t.offers.map((x) => ({
            questions: findings(t, x),
            decisionDate: renewalDate(x),
            hurricaneScenarios:
              t.state === "FL" && t.product === "Home" ? roofScenarios(x) : [],
          })),
          request: requestText(t, offer, args.includes("--es"), false),
        },
        null,
        2,
      ),
    );
} catch {
  console.error(
    JSON.stringify({
      error:
        "Expected --demo or --input case.json or --input - with a valid v1 case.",
    }),
  );
  process.exitCode = 2;
}
