"use client";

// The search page's live half: loading, the words, the address, the status line and every state. Everything runs in the
// browser (lib/search/client); the words live after the # of the address, which is never sent to a server.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import AppLink from "@/components/AppLink";
import type { Locale } from "@/i18n/routing";
import { MODE_HOME } from "@/lib/modes";
import { createSearchClient, type SearchClient } from "@/lib/search/client";
import type { Found, Mode } from "@/lib/search/engine";
import PartCounts from "./PartCounts";
import SearchField, { focusSearchField, SEARCH_EVENT } from "./SearchField";
import SearchHit from "./SearchHit";
import SidePanel, { nameAttrs, type Part } from "./SidePanel";
import "./search.css";

export type SearchLabels = Record<
  | "field" | "hint" | "clear" | "privacy" | "topics" | "results" | "foundOne" | "found" | "countOne" | "count" | "placesOne"
  | "places" | "moreOne" | "more" | "noneHere" | "nothing" | "nothingHelp" | "mean" | "relaxed" | "loading" | "partial"
  | "failed" | "failedHelp" | "retry" | "parts",
  string
>;

const FIRST_WIDE = 4;
const FIRST_NARROW = 3;
const STEP = 8;
const TYPING = 120;

type Load = "loading" | "ready" | "failed";
type Answer = Found & { query: string; titlesOnly: boolean };

const count = (one: string, many: string, n: number) => (n === 1 ? one : many.replace("{n}", String(n)));

function wordsInAddress(): string {
  const raw = /^#q=(.*)$/.exec(window.location.hash)?.[1] ?? "";
  try {
    return decodeURIComponent(raw).slice(0, 200);
  } catch {
    return "";
  }
}
const writeAddress = (words: string) =>
  window.history.replaceState(null, "", words ? `#q=${encodeURIComponent(words)}` : window.location.pathname + window.location.search);

export default function SearchPage({
  locale,
  labels: L,
  types,
  parts,
  topics,
  head,
}: {
  locale: Locale;
  labels: SearchLabels;
  types: Record<string, string>;
  /** The three parts of the site, in reading order. */
  parts: Part[];
  topics: Record<Mode, string[]>;
  /** The title and the line under it. */
  head: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const client = useRef<SearchClient | null>(null);
  const timer = useRef(0);
  const [mounted, setMounted] = useState(false);
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState("");
  const [meta, setMeta] = useState<Load>("loading");
  const [text, setText] = useState<Load>("loading");
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [first, setFirst] = useState(FIRST_WIDE);
  const [shown, setShown] = useState<Partial<Record<Mode, number>>>({});

  /** New words, applied at once; the field follows when they did not come from it. */
  const apply = useCallback((words: string, fromField?: boolean) => {
    window.clearTimeout(timer.current);
    const field = input.current;
    if (!fromField && field) {
      field.value = words;
      if (words) field.dir = "auto";
      else field.removeAttribute("dir");
    }
    setTyped(words);
    setQuery((before) => {
      if (before.trim() !== words.trim()) setShown({});
      return words;
    });
  }, []);

  const search = useCallback(
    (words: string, fromField?: boolean) => {
      apply(words, fromField);
      writeAddress(words.trim());
    },
    [apply],
  );

  useLayoutEffect(() => {
    setFirst(window.matchMedia("(min-width: 64rem)").matches ? FIRST_WIDE : FIRST_NARROW);
    const shared = wordsInAddress();
    const early = input.current?.value ?? ""; // typed before the script arrived
    if (shared) apply(shared);
    else if (early) search(early, true);
    else if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
    setMounted(true);
  }, [apply, search]);

  useEffect(() => {
    const onHash = () => {
      // another fragment (the skip link) says nothing about the words
      if (window.location.hash === "" || window.location.hash.startsWith("#q=")) apply(wordsInAddress());
    };
    let later = 0;
    const onSent = (e: Event) => {
      const words = String((e as CustomEvent).detail ?? "");
      search(words);
      // after the phone menu has closed
      later = window.setTimeout(() => (words ? heading.current?.focus() : focusSearchField()));
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener(SEARCH_EVENT, onSent);
    return () => {
      window.clearTimeout(later);
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener(SEARCH_EVENT, onSent);
    };
  }, [apply, search]);

  const loadText = useCallback((c: SearchClient) => {
    setText("loading");
    void c.loadText().then((r) => {
      if (client.current === c) setText(r.ok ? "ready" : "failed");
    });
  }, []);

  useEffect(() => {
    const c = createSearchClient();
    client.current = c;
    setMeta("loading");
    setText("loading");
    void c.loadMeta().then((r) => {
      if (client.current !== c) return;
      setMeta(r.ok ? "ready" : "failed");
      if (r.ok) loadText(c);
    });
    return () => {
      client.current = null;
      c.close();
    };
  }, [attempt, loadText]);

  const words = query.trim();
  const asked = words.length > 1;

  useEffect(() => {
    if (!asked) {
      setAnswer(null);
      return;
    }
    const c = client.current;
    if (!c || meta !== "ready") return;
    void c.search(words).then((r) => {
      if (client.current !== c) return;
      if (r.state === "found") setAnswer({ ...r.found, query: r.query, titlesOnly: r.titlesOnly });
      else if (r.state === "failed") setMeta("failed");
    });
  }, [words, asked, meta, text]);

  const retry = () => {
    if (meta === "ready" && client.current) loadText(client.current);
    else setAttempt((n) => n + 1);
    input.current?.focus();
  };

  const hits = asked && answer ? answer.hits : [];
  // Nothing by title while the text is missing is not "nothing found".
  const view: "failed" | "loading" | "start" | "nothing" | "results" =
    meta === "failed" ? "failed"
    : !mounted ? "loading"
    : !asked ? "start"
    : !answer ? "loading"
    : hits.length ? "results"
: !answer.titlesOnly ? "nothing"
    : text === "failed" ? "failed"
    : "loading";
  const textLost = view !== "failed" && text === "failed" && meta === "ready";

  let status: ReactNode = "";
  if (view === "loading" && asked && (meta !== "ready" || text === "loading")) status = L.loading;
  else if (view === "results") {
    const found = count(L.foundOne, L.found, hits.length);
    const more = [answer!.relaxed ? L.relaxed : "", answer!.titlesOnly && text === "loading" ? L.partial : ""].filter(Boolean);
    status = more.length ? [`${found}.`, ...more].join(" ") : found;
  } else if (view === "nothing") {
    const [before, after] = L.nothing.split("{q}");
    status = (
      <>
        {before}
        <bdi>{answer!.query}</bdi>
        {after}
      </>
    );
  }

  const partLinks = (
    <ul className="part-links">
      {parts.map((p) => (
        <li key={p.mode}>
          <AppLink className="search-pill" href={MODE_HOME[p.mode]}>
            <i className="mode-dot" data-mode={p.mode} aria-hidden="true" />
            <span {...nameAttrs(p)}>{p.name}</span>
          </AppLink>
        </li>
      ))}
    </ul>
  );

  const failure = (
    <div className="search-note" role="alert">
      <p className="note-title">{L.failed}</p>
      <p>{L.failedHelp}</p>
      <p>
        <button type="button" className="btn" onClick={retry}>
          {L.retry}
        </button>
      </p>
      {partLinks}
    </div>
  );

  const pick = (topic: string) => {
    flushSync(() => search(topic));
    heading.current?.focus();
  };
  const showMore = (mode: Mode, from: number) => {
    flushSync(() => setShown((s) => ({ ...s, [mode]: from + STEP })));
    document.querySelectorAll<HTMLElement>(`#side-${mode} .hit-title a`)[from]?.focus();
  };

  const byPart = parts.map((part) => ({ part, own: hits.filter((h) => h.piece.mode === part.mode) }));
  const panels = (
    <>
      {view === "results" ? <PartCounts label={L.parts} parts={byPart.map(({ part, own }) => ({ ...part, count: own.length }))} /> : null}
      <div className="sides" data-full={view === "results" ? byPart.filter((p) => p.own.length).length : undefined}>
        {byPart.map(({ part, own }) => {
          if (view === "loading")
            return (
              <SidePanel key={part.mode} part={part}>
                <div className="bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              </SidePanel>
            );
          if (view === "start")
            return (
              <SidePanel key={part.mode} part={part}>
                <h3 className="side-topics">{L.topics}</h3>
                <ul className="topics">
                  {topics[part.mode].map((t) => (
                    <li key={t}>
                      <button type="button" className="search-pill" onClick={() => pick(t)}>
                        <bdi>{t}</bdi>
                      </button>
                    </li>
                  ))}
                </ul>
              </SidePanel>
            );
          const n = shown[part.mode] ?? first;
          const rest = Math.min(STEP, own.length - n);
          return (
            <SidePanel key={part.mode} part={part} empty={!own.length} count={own.length ? count(L.countOne, L.count, own.length) : undefined}>
              {own.length ? (
                <ul className="hits">
                  {own.slice(0, n).map((h) => (
                    <SearchHit
                      key={h.piece.url}
                      hit={h}
                      locale={locale}
                      type={types[h.piece.type]}
                      places={h.places ? count(L.placesOne, L.places, h.places) : undefined}
                    />
                  ))}
                </ul>
              ) : (
                <p className="side-none">{L.noneHere}</p>
              )}
              {rest > 0 ? (
                <button type="button" className="btn side-more" onClick={() => showMore(part.mode, n)}>
                  {count(L.moreOne, L.more, rest)}
                </button>
              ) : null}
            </SidePanel>
          );
        })}
      </div>
    </>
  );

  return (
    // No click on this page is measured: a button's own words can be the query.
    <div className="search-page" data-ga-no-click="">
      <div className="search-head">
        {head}
        <div className="search-live search-controls">
          <SearchField
            id="search-q"
            label={L.field}
            hint={L.hint}
            inputRef={input}
            pageField
            onText={(value) => {
              setTyped(value);
              window.clearTimeout(timer.current);
              timer.current = window.setTimeout(() => search(value, true), TYPING);
            }}
            onSubmit={() => {
              const value = input.current?.value ?? "";
              flushSync(() => search(value, true));
              if (value.trim()) heading.current?.focus();
            }}
            clear={{
              label: L.clear,
              show: typed !== "",
              onClear: () => {
                search("");
                input.current?.focus();
              },
            }}
          />
          <p className="search-privacy">{L.privacy}</p>
        </div>
      </div>
      <div className="search-live">
        <h2 className="sr-only" tabIndex={-1} ref={heading}>
          {L.results}
        </h2>
        <p className={status && view !== "nothing" ? "search-status" : "search-status sr-only"} role="status">
          {status}
        </p>
        {view === "failed" ? (
          failure
        ) : view === "nothing" ? (
          <div className="search-note">
            <p className="note-title">{status}</p>
            {answer!.suggestion ? (
              <p className="note-row">
                {L.mean}
                <button
                  type="button"
                  className="search-pill"
                  onClick={() => {
                    search(answer!.suggestion!);
                    input.current?.focus();
                  }}
                >
                  <bdi>{answer!.suggestion}</bdi>
                </button>
              </p>
            ) : null}
            <p>{L.nothingHelp}</p>
            {partLinks}
          </div>
        ) : (
          <>
            {textLost ? failure : null}
            {panels}
          </>
        )}
      </div>
    </div>
  );
}
