"use client";

// The search page's live half: loading, the words, the address, the status line and every state. Everything runs in the
// browser (lib/search/client). The words live in history.state, never in the address (lib/search/address), and GA4 is
// off while this page is on screen.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import AppLink from "@/components/AppLink";
import { configuredGaId, holdGa } from "@/components/engagement/AnalyticsCore";
import type { Locale } from "@/i18n/routing";
import { MODE_HOME } from "@/lib/modes";
import { keepWords, keptWords, takeWords, tellRouter } from "@/lib/search/address";
import { createSearchClient, type SearchClient } from "@/lib/search/client";
import type { Found, Mode } from "@/lib/search/engine";
import PartCounts from "./PartCounts";
import SearchField, { focusSearchField, SEARCH_EVENT } from "./SearchField";
import SearchHit from "./SearchHit";
import SidePanel, { nameAttrs, type Part } from "./SidePanel";
import "./search.css";

export type SearchLabels = Record<
  | "field" | "hint" | "clear" | "privacy" | "topics" | "results" | "foundOne" | "found" | "countOne" | "count" | "placesOne"
  | "places" | "moreOne" | "more" | "noneHere" | "nothing" | "nothingHelp" | "mean" | "relaxed" | "loading" | "searching" | "partial"
  | "failed" | "failedHelp" | "retry" | "parts",
  string
>;

const FIRST_WIDE = 4;
const FIRST_NARROW = 3;
const STEP = 8;
const TYPING = 120;
/** About a frame: a new answer slower than this shows as loading, so the old one is not read as it. */
const SLOW = 50;

type Load = "loading" | "ready" | "failed";
type Answer = Found & { query: string; titlesOnly: boolean };

const count = (one: string, many: string, n: number) => (n === 1 ? one : many.replace("{n}", String(n)));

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
      keepWords(words.trim());
    },
    [apply],
  );

  // before any effect of the analytics can load the tag or send
  useLayoutEffect(() => {
    const gaId = configuredGaId();
    return gaId ? holdGa(gaId, window as never) : undefined;
  }, []);

  useLayoutEffect(() => {
    setFirst(window.matchMedia("(min-width: 64rem)").matches ? FIRST_WIDE : FIRST_NARROW);
    const shared = takeWords();
    const sync = shared === null ? 0 : window.setTimeout(tellRouter);
    const held = shared ?? keptWords();
    const early = input.current?.value ?? ""; // typed before the script arrived
    if (held) apply(held);
    else if (early) search(early, true);
    else if (window.matchMedia("(pointer: fine)").matches) input.current?.focus({ preventScroll: true });
    setMounted(true);
    return () => window.clearTimeout(sync);
  }, [apply, search]);

  // a word typed just before leaving must not be written into the next page's history
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    // An address that gets "#q=" while the page is open. Capture, and the event stops here: a tag listening on the same
    // events would read the words (a hashchange carries both addresses).
    const onArrive = (e: Event) => {
      const { oldURL = "", newURL = "" } = e as HashChangeEvent;
      const words = takeWords();
      if (words === null && !`${oldURL} ${newURL}`.includes("#q=")) return;
      e.stopImmediatePropagation();
      if (words !== null) apply(words);
    };
    // Back and forward between entries of this page
    const onPop = () => {
      const held = keptWords();
      if (held !== null) apply(held);
    };
    let later = 0;
    const onSent = (e: Event) => {
      const words = String((e as CustomEvent).detail ?? "");
      search(words);
      // after the phone menu has closed
      later = window.setTimeout(() => (words ? heading.current?.focus() : focusSearchField()));
    };
    window.addEventListener("popstate", onArrive, true);
    window.addEventListener("hashchange", onArrive, true);
    window.addEventListener("popstate", onPop);
    window.addEventListener(SEARCH_EVENT, onSent);
    return () => {
      window.clearTimeout(later);
      window.removeEventListener("popstate", onArrive, true);
      window.removeEventListener("hashchange", onArrive, true);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener(SEARCH_EVENT, onSent);
    };
  }, [apply, search]);

  const loadText = useCallback((c: SearchClient) => {
    setText("loading");
    void c.loadText().then((r) => {
      if (client.current === c) setText(r.ok ? "ready" : "failed");
    });
  }, []);

  const load = useCallback(
    (c: SearchClient) => {
      setMeta("loading");
      setText("loading");
      void c.loadMeta().then((r) => {
        if (client.current !== c) return;
        setMeta(r.ok ? "ready" : "failed");
        if (r.ok) loadText(c);
      });
    },
    [loadText],
  );

  useEffect(() => {
    const c = createSearchClient();
    client.current = c;
    load(c);
    return () => {
      client.current = null;
      c.close();
    };
  }, [load]);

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
    // the same client: one whose worker stopped answering goes on in the page
    const c = client.current;
    if (c) (meta === "ready" ? loadText : load)(c);
    input.current?.focus();
  };

  // The answer on screen may be of the words before these. For a frame it stays as it was, so typing does not flicker;
  // after that the panels show as loading. The timer runs on through further typing, until an answer is current.
  const stale = asked && answer !== null && answer.query !== words;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!stale) return;
    const later = window.setTimeout(() => setSlow(true), SLOW);
    return () => {
      window.clearTimeout(later);
      setSlow(false);
    };
  }, [stale]);

  const hits = asked && answer ? answer.hits : [];
  // Nothing by title while the text is missing is not "nothing found".
  const view: "failed" | "loading" | "start" | "nothing" | "results" =
    meta === "failed" ? "failed"
    : !mounted ? "loading"
    : !asked ? "start"
    : !answer || (stale && slow) ? "loading"
    : hits.length ? "results"
: !answer.titlesOnly ? "nothing"
    : text === "failed" ? "failed"
    : "loading";
  const textLost = view !== "failed" && text === "failed" && meta === "ready";

  let status: ReactNode = "";
  if (view === "loading" && asked && stale && meta === "ready") status = L.searching;
  else if (view === "loading" && asked && (meta !== "ready" || text === "loading")) status = L.loading;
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
      <div
        className="sides"
        aria-busy={stale || view === "loading" ? true : undefined}
        data-full={view === "results" ? byPart.filter((p) => p.own.length).length : undefined}
      >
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
