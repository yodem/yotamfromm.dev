/** Sign-in callbackUrl: only relative paths that start with a single "/". Anything else becomes "/". */
export function safeCallbackPath(input: string | null | undefined): string {
  if (typeof input !== "string" || !input.startsWith("/")) return "/";
  if (input.startsWith("//") || input.includes("\\") || input.includes("://")) return "/";
  return input;
}
