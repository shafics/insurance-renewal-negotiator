import counties from "../src/counties.json" with { type: "json" };

// The only possible upstream request is an OIR county × profile pair.
// No incoming headers, cookies, raw query strings, or request bodies are relayed.
export async function GET(request) {
  const q = new URL(request.url).searchParams;
  const county = q.get("county"),
    id = q.get("profile");
  const fail = (status) =>
    Response.json(
      {
        error:
          status === 400
            ? "Select one Florida county and sample."
            : "CHOICES unavailable.",
      },
      { status, headers: { "Cache-Control": "no-store" } },
    );
  if (q.size !== 2 || !counties.includes(county) || !/^[1-6]$/.test(id))
    return fail(400);
  const home = Number(id) > 3;
  const url = new URL("https://choices.floir.gov/PandC/Data/CountyRates");
  url.search = new URLSearchParams({
    iId: home ? "2" : "1",
    eId: id,
    county,
  }).toString();
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(8500),
      redirect: "error",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return fail(502);
    const data = await response.json();
    if (
      ((typeof data.Name === "string" ? data.Name.toLowerCase() : "") !==
        county.toLowerCase() &&
        !(county === "Miami-Dade" && data.Name === "Dade")) ||
      !Array.isArray(data.Rates) ||
      data.Rates.length > 500 ||
      (home
        ? data.RateColumn !== "Rate"
        : !/^All Coverages/i.test(data.Rate2Column))
    )
      return fail(502);
    const rows = data.Rates.map((r) => ({
      name: typeof r.Name === "string" ? r.Name.trim() : "",
      sample: home ? r.Rate : r.Rate2,
    })).filter(
      (r) =>
        r.name &&
        r.name.length <= 160 &&
        typeof r.sample === "number" &&
        r.sample > 0 &&
        r.sample <= 1e7,
    );
    if (!rows.length) return fail(502);
    return Response.json(
      { county, profile: id, asOf: new Date().toISOString(), rows },
      { headers: { "Cache-Control": "public, max-age=0, s-maxage=1800" } },
    );
  } catch {
    return fail(502);
  }
}
