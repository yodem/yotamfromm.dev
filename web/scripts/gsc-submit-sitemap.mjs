// One-off: submit the sitemap to Search Console (Sitemaps API). Run once on a machine with the key file:
//   GOOGLE_APPLICATION_CREDENTIALS=/path/key.json SITE_URL=https://yotamfromm.dev GSC_SITE_URL=sc-domain:yotamfromm.dev \
//     node scripts/gsc-submit-sitemap.mjs
// This is the only place with the Search Console write scope. It prints HTTP status codes and Google's sitemap status
// fields only; never a token or an error body. The service account must be a Full user on the property.
import { GoogleAuth } from "google-auth-library";

const siteUrl = (process.env.SITE_URL ?? "").replace(/\/+$/, "");
const property = process.env.GSC_SITE_URL ?? "";
if (!siteUrl || !property || !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error("Set SITE_URL, GSC_SITE_URL and GOOGLE_APPLICATION_CREDENTIALS.");
  process.exit(1);
}

const sitemap = `${siteUrl}/sitemap.xml`;
const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/sitemaps/${encodeURIComponent(sitemap)}`;
const FIELDS = ["lastSubmitted", "lastDownloaded", "errors", "warnings", "isPending"];

let token;
try {
  const auth = new GoogleAuth({ keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS, scopes: ["https://www.googleapis.com/auth/webmasters"] });
  const client = await auth.getClient();
  token = (await client.getAccessToken()).token;
  if (!token) throw new Error("no token");
} catch {
  console.error("Token request failed.");
  process.exit(1);
}

async function call(method) {
  const res = await fetch(endpoint, { method, headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20_000) });
  console.log(`${method} ${res.status}`);
  if (method === "GET" && res.ok) {
    const body = await res.json().catch(() => ({}));
    for (const f of FIELDS) if (f in body) console.log(`  ${f}: ${body[f]}`);
  }
  return res.status;
}

await call("GET");
const status = await call("PUT");
await call("GET");
process.exit(status === 200 || status === 204 ? 0 : 1);
