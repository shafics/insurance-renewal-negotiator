# Insurance Renewal Negotiator

[**Review a renewal**](https://depthfirst.dev/skills/insurance) · [Download the agent](https://depthfirst.dev/skills/insurance/insurance-renewal-negotiator.zip) · [Example report](https://depthfirst.dev/skills/insurance/example.pdf) · [Source ZIP](https://depthfirst.dev/skills/insurance/source.zip)

Compare home and auto renewals privately. Check how the price changes across the household, verify terms on the source page and prepare questions for an agent. The calculator works without an account or AI key.

**Why a $150 lower home premium can cost $30 more**

| Fictional example | Renewal | Revised offer |
|---|---:|---:|
| Home | $4,950 | $4,800 |
| Auto for six months | $900 | $990 |
| Annualized household | $6,750 | $6,780 |

The second half of each auto year is projected at an unchanged rate. The companion policy adds $180 for the year. The original outside offer also increased the hurricane deductible from $10,000 to $25,000.

![The fictional Sarasota household comparison](docs/overview.png)

## One-minute walkthrough

1. Open the [example](https://depthfirst.dev/skills/insurance). Select **Outside quote**, then compare the deductible and annual costs with the renewal. Select **Matched revision** to see the $30 reversal.
2. Choose **Draft questions** and review the wording in English or Spanish. Record a reply and add a revision. Every copied value requires fresh verification.
3. Choose **Review my renewal** to start clean. Supply an alias and product. Add a readable PDF, JPEG or PNG, or enter known amounts. [Try a synthetic PDF](https://depthfirst.dev/skills/insurance/sample-policy.pdf). Select each source reference and check the value. Enter full-term rates, not a monthly installment. Confirm extra fees and deposits.
4. Add the previous term and competing versions. Review missing terms, costs and any bundle loss. Export the report, calendar file or encrypted backup before leaving. [Mobile screenshot](docs/mobile.png)

## Local use

Use Node 24 and npm. The production build creates the web app and both ZIP downloads.

```sh
npm ci
npm run build
npm run demo
npm run dev
```

Open http://127.0.0.1:4217/skills/insurance. Serve the complete dist directory with the base-path rewrite and headers in vercel.json. Localhost or HTTPS is required for browser crypto. Network access is needed for the initial code and reader assets. Wait for **Offline reader ready** before disconnecting. Reloading requires a server.

## Install the agent

Extract the ZIP in a supported host's project skills directory and keep its root folder. Read SKILL.md and the [guide](skills/insurance-renewal-negotiator/references/guide.md). For offline arithmetic after extraction, use `node scripts/insurance.cjs --demo` or `node scripts/insurance.cjs --input references/sarasota.json --format text --es` from the extracted folder. There are no runtime package installs for this command. Other hosts can use the [universal prompt](universal-prompt.md). External assistants process any information you send them separately.

## Verification

```sh
npm run lint && npm test && npm run build && npm run package-check
npx playwright install --with-deps chromium firefox webkit
node scripts/fixtures.mjs
FULL_MATRIX=1 npm run e2e
node scripts/benchmark.mjs
```

Run the benchmark separately from the web server and tests. [Benchmark results](docs/benchmark.json) cover 32 synthetic PDFs, 20 embedded-text and 12 raster files. Each has five labeled critical fields. The last layout in each five-case group is reserved for evaluation. This narrow corpus is a regression check. Real carrier forms, unstructured clauses, handwriting, ambiguous amounts and mixed-language forms require manual review. No live insurance database or underwriting service is connected.

## Privacy and limits

Documents and OCR stay in browser memory. Hosting can log normal asset requests. Personal fields, draft texts and backups remain your responsibility. No accounts, messages, applications, policy changes, carrier quotes or claims handling. Florida home and auto are the primary workflows. Other policies have manual recordkeeping support. A match means only that the reviewed fields match, and cannot establish complete coverage equivalence.

[Method and limitations](docs/product-boundaries.md) · [Sources](docs/sources.md) · [Security](SECURITY.md) · [Deployment](docs/release.md) · [Contributing](CONTRIBUTING.md)

MIT for original code. Third-party software retains its licenses. See [bundled notices](https://depthfirst.dev/skills/insurance/licenses.txt).
