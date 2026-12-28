import RootShell from "@/components/RootShell";
import { baseMetadataFor } from "@/lib/metadata";

export const metadata = baseMetadataFor("en");

// A root layout per mode group: <html lang="en" dir="ltr" data-mode="developer">, the persistent header, the footer.
export default function Layout({ children }: { children: React.ReactNode }) {
  return <RootShell mode="developer">{children}</RootShell>;
}
