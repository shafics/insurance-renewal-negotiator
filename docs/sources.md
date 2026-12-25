# Source register

Reviewed December 24, 2026. These are Florida resources. Review current versions and policy dates before using them. Only the market lookup queries live public data.

| Publisher and release | Application | Reference |
|---|---|---|
| Florida Senate, 2026 `626.112 | Licensing and solicitation boundary | [Statute](https://flsenate.gov/Laws/Statutes/2026/0626.112) |
| Florida Senate, 2026 `626.854 | Public adjusting boundary | [Statute](https://www.flsenate.gov/Laws/Statutes/2026/626.854) |
| DFS consumer guidance | Home, separate flood, wind and roof questions | [Home overview](https://www.myfloridacfo.com/division/consumers/understanding-insurance/homeownersinsuranceoverview) |
| DFS consumer guidance | PIP, bodily injury, liability, vehicle review | [Auto overview](https://www.myfloridacfo.com/division/consumers/understanding-insurance/personal-automobile-insurance-overview) |
| DFS guidance | Hurricane trigger and prior events | [Deductible guide](https://www.myfloridacfo.com/division/consumers/consumerprotections/floridashurricanedeductible) |
| DFS, revised form April 2026 | Inspection, wind mitigation features and conditional validity | [Form and instructions](https://www.myfloridacfo.com/division/consumers/storm/mitigation-notices-inspections-and-forms) |
| OIR, July 2026 | March 31 county data. Sarasota homeowners with wind $3,457. Historical reference only. | [Report](https://floir.gov/docs-sf/default-source/property-and-casualty/stability-unit-reports/july-2026-isu-report.pdf#page=21) |
| OIR CHOICES | Sample rates by county and example risk, excluded from calculations | [Home](https://choices.floir.gov/pandc/homeowners/) and [Auto](https://choices.floir.gov/pandc/auto) |
| FMAP | Optional independent referral resource | [Consumers](https://www.fmap.org/consumers) |

## Sample rate data

The CHOICES public county tables supply sample names and dollar amounts for identifiable fictional risk profiles. The relay uses CHOICES CountyRates from the official home and auto pages. Profiles 1–3 show auto All Coverages, profiles 4–6 show home Rate. The [county list](../src/counties.json) uses the CHOICES county names. The app requests one county at a time on demand. It uses no carrier links from the feed. The median is an unweighted midpoint among returned positive sample rows. It does not represent the price a specific household should pay. Unreported and trade-secret data can be missing.

The [saved Sarasota examples](../src/sarasota-samples.json) were retrieved December 24, 2026, Eastern time. They are used only for the matching county and profile during a lookup failure. Dates identify retrieval, not insurer filing dates. Source data can change. Verify directly with Florida OIR and a licensed agent.

[Florida mitigation guidance](https://myfloridacfo.com/division/consumers/storm/hurricane-mitigation) and [shopping questions](https://www.myfloridacfo.com/Division/ICA/ShoppingforInsurance/Tips) inform the checklist. Eligibility always needs confirmation.

The CHOICES county selector and data differ for Miami-Dade (returned as Dade) and DeSoto (capitalization). The relay checks the response county case-insensitively and recognizes the single Dade alias. It rejects unrelated counties.
