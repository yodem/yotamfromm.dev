import { NextResponse } from "next/server";
import { linkerAllowedForRequest } from "@/components/sefaria/gate";

// r8 G4: whether the Sefaria Linker may load for this request (not next to an admin session, B6). Read per request.
export const dynamic = "force-dynamic";

export async function GET() {
  const allowed = await linkerAllowedForRequest();
  return NextResponse.json({ allowed }, { headers: { "Cache-Control": "no-store" } });
}
