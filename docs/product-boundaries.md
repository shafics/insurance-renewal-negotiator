# Product boundaries and calculation guide

This tool records figures and lets the consumer choose which versions to review. It has no carrier recommendations, commission, lead transfer, automatic purchase, cancellation, claims preparation, adjusting or legal interpretation. The templates remain editable. Coverage questions, conflicting endorsements and individual insurance decisions belong with a licensed professional. Obtain qualified state-specific review before adding advice, referrals for compensation, transaction features or insurer integrations. No regulatory approval is asserted.

## Architecture

The static React app uses the same TypeScript calculations and input validation as the bundled CLI. PDF.js extracts text, with Tesseract OCR for pages containing little text. The two languages available for image recognition are English and Spanish. Files are capped at 16 MB and 60 pages. OCR is limited to 90 seconds per import. Split long scans. The parser accepts supported label-value lines. Values, dates and exclusions can be missed. Only checked fields participate in a verified comparison. A conflict asks for human resolution. The app cannot determine endorsement precedence. Use distinct cases for separate properties. Compare vehicles by aliases and manually record per-vehicle terms. Legal equivalence of coverage is outside this tool.

## Cost calculation

All values are USD integer cents internally. A term total includes the confirmed premium plus only additional mandatory fees, taxes and installment charges, less verified credits that are outside the premium. A credited deposit must not be added. If entering payments, separate them with semicolons and include all payments once. The itemized premium sum should match the stated premium. Irregular dates, conflicts and inconsistent schedules prevent a reliable projection.

Annualize complete six-month premiums by doubling them and retain full-year rates as written. Add each related household expense once, including projected companion rates. Add only incremental net one-time expenses for first-year comparisons. The renewal less the other version is the annualized difference. Matching requires reviewed terms, written pricing, consistent dates and all material fields accounted for. Actual payment differences need matching elapsed periods and written evidence. The app does not authenticate a document.

For a confirmed percentage basis, multiply by basis points and round half up to a cent. Apply applicable minimum and maximum. Unknown trigger or prior hurricane history prevents automatic illustration. A hypothetical single covered loss considers only the applicable known deductible up to the covered loss amount. Roof schedules, water caps, flood, wind and other exclusions need separate checks. No payout predictions.

## Demonstration limits

This release uses deterministic rules. It cannot parse every insurer layout, perform live underwriting, independently verify discount eligibility, infer credits from inspections or automatically compare multiple carriers' legal language. Source text is available in the current review. Reattach the same file for full page text after reopening. Encrypted exports preserve field excerpts. Spanish drafts retain some technical field names. Calendar entries are personal reminders, never official deadlines.
