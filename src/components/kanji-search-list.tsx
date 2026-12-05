"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/language-switch";
import { Tr } from "@/components/tr";
import { allKanji, getKanji, type RadicalSense } from "@/lib/db";
import { ui } from "@/lib/i18n";
import { readingLine } from "@/lib/format";
import { searchKanji } from "@/lib/search";

export function KanjiSearchList() {
  const kanji = allKanji();
  const lang = useLang();
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  useEffect(() => {
    if (!query.trim()) {
      setApplied("");
      return;
    }
    const timer = setTimeout(() => setApplied(query), 150);
    return () => clearTimeout(timer);
  }, [query]);
  const result = searchKanji(kanji, applied, lang);
  const headChars = new Set(
    result.radicals.flatMap((sense) => (sense.chars.length === 1 ? sense.chars : [])),
  );
  const visible = result.kanji.filter((entry) => !headChars.has(entry.char));

  return (
    <>
      <form
        role="search"
        className="px-5 pb-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <label htmlFor="kanji-search" className="sr-only">
          <Tr {...ui.searchLabel} />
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
            placeholder=""
            aria-controls={listId}
            className="h-12 w-full rounded-2xl border border-line bg-card pr-12 pl-4 text-base text-ink outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-seal [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
          />
          {query ? null : (
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base text-muted">
              <Tr {...ui.searchPlaceholder} />
            </span>
          )}
          {query ? (
            <button
              type="button"
              aria-label={ui.clear[lang]}
              suppressHydrationWarning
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
      {visible.length === 0 && result.radicals.length === 0 ? (
        <p
          id={listId}
          role="status"
          className="border-t border-line px-5 py-10 text-center text-sm text-muted"
        >
          <Tr {...ui.noResults} />
        </p>
      ) : (
        <ul id={listId} className="border-t border-line">
          {result.radicals.map((sense) => (
            <li key={sense.id} className="border-b border-line bg-seal-soft/60">
              <RadicalHead sense={sense} lang={lang} />
            </li>
          ))}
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
                    <Tr fr={entry.meaningsFr[0]} en={entry.meaningsEn[0]} ja={entry.meaningsJa[0]} />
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

function RadicalHead({ sense, lang }: { sense: RadicalSense; lang: "fr" | "en" | "ja" }) {
  const senseWord = (lang === "en" ? sense.en : sense.fr)[0];
  const linkChar = sense.chars.length === 1 ? sense.chars[0] : undefined;
  const linked = linkChar ? getKanji(linkChar) : undefined;
  const body = (
    <>
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-card font-kanji text-[1.85rem] text-seal shadow-[inset_0_0_0_1px_rgba(194,65,45,0.35)]">
        {sense.chars[0]}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[1.05rem] font-medium text-ink">
          {sense.chars.join("  ")}
        </span>
        <span className="mt-0.5 block truncate text-sm text-muted">
          <Tr {...ui.radical} />
          {senseWord && lang !== "ja" ? <span>{" · "}{senseWord}</span> : null}
        </span>
      </span>
    </>
  );
  const className = "flex items-center gap-4 px-5 py-3.5";
  if (!linked || !linkChar) return <div className={className}>{body}</div>;
  return (
    <Link href={`/kanji/${encodeURIComponent(linkChar)}`} className={`${className} transition-colors hover:bg-card active:bg-seal-soft`}>
      {body}
    </Link>
  );
}
