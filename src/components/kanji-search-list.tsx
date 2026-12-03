"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { allKanji } from "@/lib/db";
import { readingLine } from "@/lib/format";
import { filterKanji } from "@/lib/search";

export function KanjiSearchList() {
  const kanji = allKanji();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const visible = filterKanji(kanji, query);

  return (
    <>
      <form
        role="search"
        className="px-5 pb-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <label htmlFor="kanji-search" className="sr-only">
          Rechercher un kanji, un radical ou un sens
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            id="kanji-search"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Kanji, radical ou sens"
            aria-controls={listId}
            className="h-12 w-full rounded-2xl border border-line bg-card pr-12 pl-4 text-base text-ink outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-seal [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
          />
          {query ? (
            <button
              type="button"
              aria-label="Effacer"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-xl text-xl leading-none text-muted hover:bg-seal-soft hover:text-ink"
            >
              ×
            </button>
          ) : null}
        </div>
      </form>
      {visible.length === 0 ? (
        <p
          id={listId}
          role="status"
          className="border-t border-line px-5 py-10 text-center text-sm text-muted"
        >
          Aucun résultat
        </p>
      ) : (
        <ul id={listId} className="border-t border-line">
          {visible.map((entry) => (
            <li key={entry.char} className="border-b border-line">
              <Link
                href={`/kanji/${encodeURIComponent(entry.char)}`}
                className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-card active:bg-seal-soft"
              >
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-card font-kanji text-[1.85rem] text-ink shadow-[inset_0_0_0_1px_var(--line)]">
                  {entry.char}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[1.05rem] font-medium text-ink">
                    {entry.meaningsFr[0]}
                  </span>
                  <span className="mt-0.5 block truncate font-kanji text-sm text-muted">
                    {readingLine(entry.on, entry.kun)}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
