// Types for the E2 research step: gather candidate sources for an accepted topic into
// content-runs/<slug>/sources.json. Types only (no values), so any module can import them under Node's type
// stripping, which cannot resolve extension-less value imports.
import type { QuoteStatus } from "../../../scripts/content/quote-check";

export type ResearchMode = "philosopher" | "developer" | "together";
export type SourceKind = "trove" | "sefaria" | "web" | "repo";

/** The topic the run is about (from content/topics.yaml, or the run's meta.json / idea.md). */
export interface ResearchTopic {
  slug: string;
  title: string;
  mode: ResearchMode;
  angle?: string;
  /** Search strings in Hebrew (Trove, Sefaria). Default: the title (and angle). */
  queries: string[];
  /** Search strings for the web and the repos. Default: the same as `queries`. */
  queriesEn: string[];
}

/** One quote the pipeline may use. Only quotes the checker found verbatim ("match") are kept. */
export interface GatheredQuote {
  text: string;
  status: QuoteStatus;
  verified: true;
  /** The surrounding source passage (at most a few sentences), for /content evidence. */
  passage: string;
}

export interface GatheredSource {
  /** Stable id: "<kind>:<key>", the dedupe key. */
  id: string;
  kind: SourceKind;
  /** Sefaria ref ("Numbers 24:16"), Trove "<bookId>:p<page>", a URL, or "<owner>/<repo>:README.md". */
  ref: string;
  /** A public URL when there is one (Trove books have none). */
  url: string | null;
  title: string;
  /** ISO date (published / updated); for Sefaria the composition year when known. Null when unknown. */
  date: string | null;
  /** A short extractive summary (no model wrote it). */
  summary: string;
  quotes: GatheredQuote[];
  /** Set when quotes were not copied: a paywalled site or a non-free licence. */
  quotesWithheld?: "paywalled" | "license";
  license?: string;
}

export type AdapterStatus = "ok" | "stub" | "skipped" | "error";

export interface AdapterReport {
  status: AdapterStatus;
  count: number;
  note?: string;
}

export interface ResearchCaps {
  /** Max sources kept per adapter. */
  perAdapter: Record<SourceKind, number>;
  /** Max sources in the whole file. */
  totalSources: number;
  quotesPerSource: number;
  quoteWords: { min: number; max: number };
  /** Max network requests and CLI calls in one run (all adapters together). */
  maxRequests: number;
  /** Max Exa search calls in one run (the paid one). */
  exaCalls: number;
  /** Max Trove books read, and pages read per book. */
  troveBooks: number;
  trovePagesPerBook: number;
  summaryChars: number;
  passageChars: number;
  timeoutMs: number;
}

export interface SourcesFile {
  version: 1;
  slug: string;
  /** Always draft: the sources are candidates for Yotam and the later steps, never published. */
  status: "draft";
  topic: Pick<ResearchTopic, "title" | "mode" | "angle" | "queries" | "queriesEn">;
  gatheredAt: string;
  caps: ResearchCaps;
  adapters: Partial<Record<SourceKind, AdapterReport>>;
  sources: GatheredSource[];
}

export interface ExecResult {
  code: number;
  stdout: string;
  stderr: string;
}
/** Runs a CLI (trove, gh) with an argument list (never a shell string). */
export type ExecLike = (cmd: string, args: string[]) => Promise<ExecResult>;

export interface HttpInit {
  method?: "GET" | "POST";
  headers?: Record<string, string>;
  body?: string;
}
export type HttpLike = (
  url: string,
  init?: HttpInit,
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** The quote checker's functions, injected (they live in scripts/content/quote-check.ts). */
export interface QuoteChecker {
  checkQuote: (quote: string, sourceText: string) => { status: QuoteStatus; failedSegment?: string };
  normalizeHebrew: (s: string, opts?: { niqqud?: boolean }) => string;
  sefariaTextFromResponse: (body: unknown) => string;
  sefariaUrl: (ref: string) => string;
}

export interface ResearchDeps {
  exec: ExecLike;
  http: HttpLike;
  env: Record<string, string | undefined>;
  quotes: QuoteChecker;
  now?: () => Date;
  caps?: Partial<ResearchCaps>;
  /** Restrict to these adapters (still filtered by mode). */
  only?: SourceKind[];
  /** Wait between retries of a rate-limited CLI call (tests pass a no-op). */
  sleep?: (ms: number) => Promise<void>;
}
