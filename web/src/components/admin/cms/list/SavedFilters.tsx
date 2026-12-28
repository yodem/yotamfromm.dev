"use client";
// Saved filters (G23): named list views kept in this browser's localStorage (a per-viewer convenience; nothing
// is sent to the server). Each one is the view's query string, re-read through the server's allowlist on load.
import { useEffect, useState } from "react";

interface Saved {
  name: string;
  qs: string;
}

/** Params that describe a result, not a view: never saved. */
const TRANSIENT = ["cursor", "done", "res", "stuck", "error", "index"];

const key = (collection: string) => `cms-saved-filters:${collection}`;

function read(collection: string): Saved[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(key(collection)) ?? "[]") as unknown;
    return Array.isArray(raw)
      ? raw.filter((s): s is Saved => !!s && typeof s.name === "string" && typeof s.qs === "string").slice(0, 30)
      : [];
  } catch {
    return [];
  }
}

function write(collection: string, list: Saved[]): void {
  try {
    window.localStorage.setItem(key(collection), JSON.stringify(list));
  } catch {
    // storage blocked (private window): the list lives until the page closes
  }
}

export default function SavedFilters({
  collection,
  base,
  copy,
}: {
  collection: string;
  base: string;
  copy: { heading: string; name: string; save: string; remove: string; none: string };
}) {
  const [ready, setReady] = useState(false);
  const [list, setList] = useState<Saved[]>([]);
  const [name, setName] = useState("");
  useEffect(() => {
    setList(read(collection));
    setReady(true);
  }, [collection]);
  if (!ready) return null;
  const save = () => {
    const p = new URLSearchParams(window.location.search);
    for (const k of TRANSIENT) p.delete(k);
    const label = name.trim().slice(0, 60);
    if (!label) return;
    const next = [...list.filter((s) => s.name !== label), { name: label, qs: p.toString() }];
    setList(next);
    write(collection, next);
    setName("");
  };
  const remove = (n: string) => {
    const next = list.filter((s) => s.name !== n);
    setList(next);
    write(collection, next);
  };
  const fieldId = `cms-saved-name-${collection}`;
  return (
    <section className="cms-saved" aria-labelledby={`cms-saved-${collection}`}>
      <h2 id={`cms-saved-${collection}`} className="cms-subhead">
        {copy.heading}
      </h2>
      {list.length === 0 ? (
        <p className="admin-hint">{copy.none}</p>
      ) : (
        <ul className="cms-saved-list">
          {list.map((s) => (
            <li key={s.name}>
              <a href={`${base}${s.qs ? `?${s.qs}` : ""}`} dir="auto">
                {s.name}
              </a>
              <button type="button" className="cms-icon-button" aria-label={copy.remove.replace("{name}", s.name)} onClick={() => remove(s.name)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="cms-saved-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label htmlFor={fieldId}>{copy.name}</label>
        <input id={fieldId} value={name} maxLength={60} dir="auto" onChange={(e) => setName(e.target.value)} />
        <button type="submit" className="cms-button">
          {copy.save}
        </button>
      </form>
    </section>
  );
}
