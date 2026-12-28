// Success checks for the outcome events (newsletter_request, generate_lead, comment_submit): pure, so a spam or failed
// submit never counts. Spam answers 400 on the newsletter and contact routes (the honeypot fails parsing); the comments honeypot fakes a 201.
const is2xx = (status: number) => status >= 200 && status < 300;
const asRecord = (body: unknown): Record<string, unknown> | null => (body !== null && typeof body === "object" ? (body as Record<string, unknown>) : null);

/** The subscribe route answers 202 { ok: true } for every accepted request (new, pending, confirmed, capped alike:
 *  anti-enumeration), so this means "subscription requested", not a confirmed sign-up. */
export function newsletterSucceeded(status: number, body: unknown): boolean {
  return is2xx(status) && asRecord(body)?.ok === true;
}

/** The contact route answers 200 { sent: true } on success; every failure is a non-2xx. */
export function contactSucceeded(status: number): boolean {
  return is2xx(status);
}

/** The comments route answers 2xx with { comment } on success. The honeypot answers spam 201 with a fake comment
 *  whose id is 0, so a real comment needs a non-zero numeric id. */
export function commentSucceeded(status: number, body: unknown): boolean {
  const comment = asRecord(asRecord(body)?.comment);
  return is2xx(status) && comment !== null && typeof comment.id === "number" && comment.id !== 0;
}
