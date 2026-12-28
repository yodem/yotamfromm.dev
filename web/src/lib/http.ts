/** JSON response that is never cached (all API and admin responses). */
export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
}

/** The database (or another dependency) is temporarily unavailable: a retryable 503, never a 500. */
export const unavailable = (): Response => json({ error: "unavailable" }, 503);

export const notConfigured = (): Response => json({ configured: false }, 503);

/** Client IP for rate limiting: the first X-Forwarded-For entry (set by the host), else "unknown". */
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  return (xff?.split(",")[0] ?? "").trim() || "unknown";
}
