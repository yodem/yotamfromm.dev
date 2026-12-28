"use client";
// Tags as chips: Enter or a comma adds the typed tag, Backspace in the empty field removes the last one, each chip has
// its own remove button. Suggestions are the tags the site already uses (a datalist).
import { useId, useState } from "react";
import { EDITOR_COPY as T } from "@/lib/cms/editor/copy";
import { parseTags } from "@/lib/cms/editor/fields";

export default function TagsInput({
  id,
  value,
  onChange,
  onBlur,
  suggestions,
  describedBy,
  invalid,
}: {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
  onBlur: () => void;
  suggestions: readonly string[];
  describedBy?: string;
  invalid?: boolean;
}) {
  const [text, setText] = useState("");
  const listId = useId();
  const add = (raw: string) => {
    const next = parseTags([...value, ...parseTags(raw)].join(","));
    if (next.length !== value.length) onChange(next);
    setText("");
  };
  return (
    <div className="cms-chips">
      {value.length ? (
        <ul aria-label={T.tagsList}>
          {value.map((t) => (
            <li key={t} className="cms-chip">
              <span dir="auto">{t}</span>
              <button type="button" aria-label={T.tagRemove(t)} onClick={() => onChange(value.filter((x) => x !== t))}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        id={id}
        dir="auto"
        list={listId}
        value={text}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        onChange={(e) => {
          const v = e.target.value;
          if (/[,،]/.test(v)) add(v);
          else setText(v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (text.trim()) add(text);
          } else if (e.key === "Backspace" && !text && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => {
          if (text.trim()) add(text);
          onBlur();
        }}
      />
      <datalist id={listId}>
        {suggestions.filter((s) => !value.includes(s)).map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}
