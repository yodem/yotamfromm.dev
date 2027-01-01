"use client";

// The ways in from the header: the link (from 64rem) and the field at the top of the phone menu (below it).
import { usePathname } from "next/navigation";
import { useId, useRef } from "react";
import AppLink from "@/components/AppLink";
import { isSearchPath } from "@/lib/search/paths";
import SearchField, { focusSearchField, onSearchPage, SEARCH_EVENT, SearchIcon } from "./SearchField";

export default function SearchEntry({ href, label }: { href: string; label: string }) {
  const here = isSearchPath(usePathname() ?? "/");
  return (
    <AppLink
      className="search-entry"
      href={href}
      aria-label={label}
      aria-current={here ? "page" : undefined}
      onClick={(e) => {
        // On a search page the link only goes to the field: a navigation would drop the words from the address.
        if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && focusSearchField()) e.preventDefault();
      }}
    >
      <SearchIcon />
      <span>{label}</span>
    </AppLink>
  );
}

export function DrawerSearch({ href, label, hint }: { href: string; label: string; hint: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="drawer-search">
      <SearchField
        id={id}
        label={label}
        hint={hint}
        inputRef={input}
        onSubmit={() => {
          const words = input.current?.value.trim() ?? "";
          if (input.current) input.current.value = "";
          if (onSearchPage()) window.dispatchEvent(new CustomEvent(SEARCH_EVENT, { detail: words }));
          else window.location.assign(words ? `${href}#q=${encodeURIComponent(words)}` : href);
        }}
      />
    </div>
  );
}
