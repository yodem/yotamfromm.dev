import { frank, miriam, mono, notoSerif, publicSans } from "@/fonts";

/** Class names that define the five --ff-* variables (src/fonts/index.ts); put them on <html>. */
export const fontVariables = [frank, notoSerif, miriam, mono, publicSans].map((f) => f.variable).join(" ");
