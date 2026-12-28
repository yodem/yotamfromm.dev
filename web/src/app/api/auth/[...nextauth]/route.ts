import { isAuthConfigured } from "@/lib/config";
import { notConfigured } from "@/lib/http";

export const dynamic = "force-dynamic";

// Not configured -> 503 JSON and Auth.js is never imported (it would throw MissingSecret, a 500).
export async function GET(req: Request) {
  if (!isAuthConfigured()) return notConfigured();
  const { handlers } = await import("@/auth");
  return handlers.GET(req as never);
}

export async function POST(req: Request) {
  if (!isAuthConfigured()) return notConfigured();
  const { handlers } = await import("@/auth");
  return handlers.POST(req as never);
}
