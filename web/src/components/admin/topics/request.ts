// The admin topics screen's one fetch helper (trailing slashes: trailingSlash is on).
export type SaveState = "idle" | "busy" | "done" | "error" | "conflict" | "safety";

export async function sendTopic(
  csrf: string,
  method: "POST" | "PATCH",
  body: unknown,
  id?: string,
): Promise<SaveState> {
  try {
    const res = await fetch(id ? `/api/admin/topics/${encodeURIComponent(id)}/` : "/api/admin/topics/", {
      method,
      headers: { "content-type": "application/json", "x-csrf-token": csrf },
      body: JSON.stringify(body),
    });
    if (res.ok) return "done";
    return res.status === 409 ? "conflict" : res.status === 422 ? "safety" : "error";
  } catch {
    return "error";
  }
}

/** Textarea lines → a sources list (blank lines dropped). */
export const linesToSources = (text: string): string[] =>
  text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
