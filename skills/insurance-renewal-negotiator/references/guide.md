# Local calculator

Use references/sarasota.json as an example and schema.json for the shape. The deliberately invalid case demonstrates validation failure. Inputs are plain JSON in USD with strings for money and percentages. Output money is integer cents. Encrypted .lock files are only for the website. Use aliases and keep cases private. Run `node scripts/insurance.cjs --input references/sarasota.json --format text --es` for an English summary and a Spanish draft.

One case uses one state, product and exposure group. Use distinct IDs, a single renewal and at most five outside alternatives. A parent ID must occur before its revision. Each field needs a value, state, method and confirmation flag. Use YYYY-MM-DD for dates. Use a full six- or twelve-month premium. Attach extra charges only once and omit unused optional fields. Set auto to the new six-month companion cost when bundled. Use related for other yearly costs. Use one row per vehicle within the vehicleRows text in the same order for each version.

The renewal minus the alternative is the projected difference. The example outside revision saves $150 on the home but adds $180 on the companion auto policy, making the household cost $30 more. The revised incumbent is $200 lower at annualized rates. No payment is verified. Check the original documents before relying on any number.
