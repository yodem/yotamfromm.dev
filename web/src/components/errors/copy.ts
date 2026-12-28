// The error pages' copy and routes, one place. Pure data: safe for the client error boundaries (error.tsx), which have no
// intl provider. Texts come from messages/he.json and en.json ("errors"); the developer block is English (en.json carries
// it as well, he.json holds the same text so the catalogues stay key for key).
import { errors as he } from "../../../messages/he.json";
import { errors as en } from "../../../messages/en.json";

export type ErrorMode = "home" | "developer" | "philosopher" | "together";
export type ErrorCode = "404" | "403" | "500";
export const ERROR_MODES: readonly ErrorMode[] = ["home", "developer", "philosopher", "together"];
export const ERROR_CODES: readonly ErrorCode[] = ["404", "403", "500"];

export interface ErrorCopy {
  label: string;
  title: string;
  line: string;
  retry: string;
  home: string;
  latest: string;
  ref: string;
}

/** The two links under the message: both stay inside the section that failed (the mode's home and its blog or latest list). */
export const ERROR_LINKS: Record<ErrorMode, { home: string; latest: string }> = {
  home: { home: "/", latest: "/about/" },
  developer: { home: "/developer/", latest: "/developer/blog/" },
  philosopher: { home: "/philosopher/", latest: "/philosopher/blog/" },
  together: { home: "/together/", latest: "/together/posts/" },
};

export const errorLocale = (mode: ErrorMode) => (mode === "developer" ? "en" : "he");

export function errorCopy(mode: ErrorMode, code: ErrorCode): ErrorCopy {
  const block = (mode === "developer" ? en.developer : he[mode]) as typeof he.home;
  const { retry, home, latest, ref } = block;
  return { ...block[code], retry, home, latest, ref };
}

/** The admin's 403 (Hebrew, generic: no role, path or reason). */
export const adminForbiddenCopy = () => he.admin403;

/** Request header the proxy sets to the requested pathname (read by global-not-found). */
export const SITE_PATH_HEADER = "x-site-path";

/** The error mode a pathname belongs to: its first segment when that is a mode, else home. */
export function errorModeOfPath(pathname: string | null | undefined): ErrorMode {
  const first = (pathname ?? "").split("/").filter(Boolean)[0];
  return first === "developer" || first === "philosopher" || first === "together" ? first : "home";
}
