import RootShell from "@/components/RootShell";
import SefariaLinker from "@/components/sefaria/SefariaLinker";
import { baseMetadata } from "@/lib/metadata";

export const metadata = baseMetadata;

// A root layout per mode group: <html lang="he" dir="rtl" data-mode="philosopher">, the persistent header, the footer.
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <RootShell mode="philosopher">
      {children}
      {/* H4-14: Sefaria citation links in the item body, loaded after the page (philosopher and together only).
          B6: never while an admin session is active (the client asks /api/linker-gate, which checks the server session). */}
      <SefariaLinker />
    </RootShell>
  );
}
