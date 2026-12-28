import RootShell from "@/components/RootShell";
import { baseMetadata } from "@/lib/metadata";

export const metadata = baseMetadata;

// A root layout per mode group: <html lang="he" dir="rtl" data-mode="home">, the persistent header, the footer.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootShell mode="home">{children}</RootShell>;
}
