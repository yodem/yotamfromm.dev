"use client";

// The round search field, on the search pages and in the phone menu. The input has no name and the form's method is
// "dialog" (outside a dialog a browser does nothing with it), so a submit before hydration or without script sends
// nothing and stays on the page.
import type { Ref } from "react";

/** A search sent from elsewhere on a search page (the phone menu); the detail is the words. */
export const SEARCH_EVENT = "site-search";
const PAGE_FIELD = "input[data-search-page-field]";

export const onSearchPage = (): boolean => document.querySelector(PAGE_FIELD) !== null;
export function focusSearchField(): boolean {
  const field = document.querySelector<HTMLInputElement>(PAGE_FIELD);
  field?.focus();
  field?.select();
  return field !== null;
}

export function SearchIcon({ d = "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20" }: { d?: string }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SearchField({
  id,
  label,
  hint,
  inputRef,
  pageField,
  onText,
  onSubmit,
  clear,
}: {
  id: string;
  label: string;
  hint: string;
  inputRef: Ref<HTMLInputElement>;
  /** The field of a search page, not the one in the menu. */
  pageField?: boolean;
  onText?: (text: string) => void;
  onSubmit: () => void;
  clear?: { label: string; show: boolean; onClear: () => void };
}) {
  return (
    <form
      className="search-form"
      role="search"
      aria-label={label}
      method="dialog"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <label className="sr-only" htmlFor={id}>
        {label}
      </label>
      <SearchIcon />
      <input
        ref={inputRef}
        id={id}
        className="search-input"
        type="text"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="search"
        maxLength={200}
        placeholder={hint}
        data-search-page-field={pageField ? "" : undefined}
        onInput={(e) => {
          const input = e.currentTarget;
          // the words set their own direction; an empty field keeps the page's
          if (input.value) input.dir = "auto";
          else input.removeAttribute("dir");
          onText?.(input.value);
        }}
      />
      {clear?.show ? (
        <button type="button" className="search-clear" aria-label={clear.label} onClick={clear.onClear}>
          <SearchIcon d="M6 6l12 12M18 6L6 18" />
        </button>
      ) : null}
    </form>
  );
}
