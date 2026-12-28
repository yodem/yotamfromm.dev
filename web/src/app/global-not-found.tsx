import { headers } from "next/headers";
import ErrorView from "@/components/errors/ErrorView";
import { errorCopy, errorModeOfPath, SITE_PATH_HEADER } from "@/components/errors/copy";
import RootShell from "@/components/RootShell";
import { baseMetadata } from "@/lib/metadata";

// The 404 for every address no page owns. The app has one root layout per mode group and no single root, so
// Next's per-segment not-found.tsx cannot render inside a shell; this file renders the shared shell itself, in the
// mode of the section the reader was in (the proxy passes the path in SITE_PATH_HEADER).
async function modeOfRequest() {
  return errorModeOfPath((await headers()).get(SITE_PATH_HEADER));
}

export async function generateMetadata() {
  return { ...baseMetadata, title: errorCopy(await modeOfRequest(), "404").title };
}

export default async function GlobalNotFound() {
  const mode = await modeOfRequest();
  return (
    <RootShell mode={mode}>
      <ErrorView mode={mode} code="404" />
    </RootShell>
  );
}
