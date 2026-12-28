// One GA4 Data API call to prove a key and property work. Prints exactly one line starting "ga4-smoke:" and never
// the key, the token or the response body. Exit 0 only on HTTP 200.
// Usage: GA4_PROPERTY_ID=<id> GA4_SA_KEY_B64=<b64> node scripts/ga4-smoke.mjs
//    or: GA4_PROPERTY_ID=<id> GOOGLE_APPLICATION_CREDENTIALS=<path to key.json> node scripts/ga4-smoke.mjs
import { GoogleAuth } from "google-auth-library";

const SCOPE = "https://www.googleapis.com/auth/analytics.readonly";

function done(line, code) {
  console.log(`ga4-smoke: ${line}`);
  process.exit(code);
}

// Mirrors serviceAccountFromEnv in src/lib/analytics/ga4-token.ts. Null means "let google-auth-library read the file".
function credentialsFromEnv() {
  const raw = process.env.GA4_SA_KEY_B64?.trim();
  if (!raw) return null;
  const o = JSON.parse(Buffer.from(raw, "base64").toString("utf8"));
  if (typeof o?.client_email !== "string" || typeof o?.private_key !== "string") throw new Error("bad key");
  const private_key = o.private_key.replace(/\\n/g, "\n");
  if (!private_key.includes("BEGIN PRIVATE KEY")) throw new Error("bad key");
  return { client_email: o.client_email, private_key };
}

try {
  const id = (process.env.GA4_PROPERTY_ID ?? "").trim();
  if (!/^\d{1,20}$/.test(id)) done("GA4_PROPERTY_ID is not set or not numeric", 2);

  let token;
  try {
    const credentials = credentialsFromEnv();
    const auth = new GoogleAuth(credentials ? { credentials, scopes: [SCOPE] } : { scopes: [SCOPE] });
    const client = await auth.getClient();
    token = (await client.getAccessToken()).token;
    if (!token) throw new Error("no token");
  } catch {
    done("token failed", 1);
  }

  // Same body as runReportBody("week") in src/lib/analytics/ga4.ts.
  const body = {
    dateRanges: [{ startDate: "7daysAgo", endDate: "today" }],
    dimensions: [{ name: "pagePath" }],
    metrics: [{ name: "screenPageViews" }],
    orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
    limit: "250",
  };
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${id}:runReport`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  let rows = 0;
  if (res.ok) {
    try {
      const data = await res.json();
      rows = Array.isArray(data.rows) ? data.rows.length : 0;
    } catch {
      rows = 0;
    }
  }
  done(`status=${res.status} rows=${rows}`, res.status === 200 ? 0 : 1);
} catch {
  done("request failed", 1);
}
