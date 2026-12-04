"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/language-switch";
import { Tr } from "@/components/tr";
import { componentVocab, kanjiUsingComponent, type ComponentWord } from "@/lib/component-uses";
import { showAllPhrase, ui, type Lang } from "@/lib/i18n";
import type { KanjiZone } from "@/lib/kanji-figure-model";
import { cachedWordFile, loadWordFile } from "@/lib/words";
import { cn } from "@/lib/utils";

const KANJI_PREVIEW = 12;
const WORD_PREVIEW = 10;

export function ComponentUses({ zone, current }: { zone: KanjiZone; current: string }) {
  const users = useMemo(() => kanjiUsingComponent(zone.id, zone.char), [zone.id, zone.char]);
  const others = users.filter((kanji) => kanji.char !== current);
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium text-ink">
          <Tr {...ui.otherKanji} />
        </h2>
        {users.length ? <p className="text-xs tabular-nums text-muted">{users.length}</p> : null}
      </div>
      {others.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          <Tr {...ui.noOtherKanji} />
        </p>
      ) : (
        <KanjiUsers key={zone.id} users={users} current={current} />
      )}
      {users.length ? <ComponentWords key={`${zone.id}-words`} users={users} /> : null}
    </div>
  );
}

function KanjiUsers({ users, current }: { users: ReturnType<typeof kanjiUsingComponent>; current: string }) {
  const [open, setOpen] = useState(false);
  const preview = users.slice(0, KANJI_PREVIEW);
  const currentEntry = users.find((kanji) => kanji.char === current);
  const shown = open
    ? users
    : currentEntry && !preview.some((kanji) => kanji.char === current)
      ? [...preview.slice(0, KANJI_PREVIEW - 1), currentEntry]
      : preview;
  return (
    <>
      <ul className="mt-2 flex flex-col gap-2">
        {shown.map((kanji) => (
          <li key={kanji.char}>
            <KanjiUserRow kanji={kanji} current={kanji.char === current} />
          </li>
        ))}
      </ul>
      {users.length > KANJI_PREVIEW && !open ? (
        <button
          type="button"
          className="mt-2 flex min-h-11 w-full items-center justify-center rounded-2xl border border-line bg-card px-3 text-sm font-medium text-ink"
          onClick={() => setOpen(true)}
        >
          <Tr {...showAllPhrase(users.length)} />
        </button>
      ) : null}
    </>
  );
}

function KanjiUserRow({ kanji, current }: { kanji: ReturnType<typeof kanjiUsingComponent>[number]; current: boolean }) {
  const className = cn(
    "flex min-h-11 items-center gap-3 rounded-2xl border px-3 py-2",
    current ? "border-seal/40 bg-seal-soft" : "border-line bg-card",
  );
  const body = (
    <>
      <span className={cn("font-kanji text-2xl", current ? "text-seal" : "text-ink")}>{kanji.char}</span>
      <span className="min-w-0 flex-1 truncate text-sm text-ink">
        <Tr fr={kanji.meaningsFr[0]} en={kanji.meaningsEn[0]} ja={kanji.meaningsJa[0]} />
      </span>
      {current ? (
        <span className="shrink-0 text-[10px] font-semibold tracking-wide text-seal">
          <Tr {...ui.thisKanji} />
        </span>
      ) : null}
      {kanji.jlpt ? (
        <span className="shrink-0 rounded-full bg-seal-soft px-2 py-0.5 text-[10px] font-semibold tracking-wide text-seal">
          {`N${kanji.jlpt}`}
        </span>
      ) : null}
    </>
  );
  if (current) {
    return (
      <div className={className} aria-current="true">
        {body}
      </div>
    );
  }
  return (
    <Link href={`/kanji/${encodeURIComponent(kanji.char)}`} className={className}>
      {body}
    </Link>
  );
}

function ComponentWords({ users }: { users: ReturnType<typeof kanjiUsingComponent> }) {
  const lang = useLang();
  const levels = useMemo(() => {
    const found = new Set<number>();
    for (const kanji of users) {
      if (kanji.jlpt && kanji.jlpt >= 2 && kanji.jlpt <= 5) found.add(kanji.jlpt);
    }
    return [...found].sort((a, b) => b - a);
  }, [users]);
  const [words, setWords] = useState<ComponentWord[] | null>(() => {
    if (levels.some((level) => !cachedWordFile(level))) return null;
    return componentVocab(users, levels.map((level) => cachedWordFile(level)));
  });

  useEffect(() => {
    let cancelled = false;
    if (levels.every((level) => cachedWordFile(level))) {
      setWords(componentVocab(users, levels.map((level) => cachedWordFile(level))));
      return;
    }
    setWords(null);
    Promise.all(levels.map((level) => loadWordFile(level)))
      .then((files) => {
        if (!cancelled) setWords(componentVocab(users, files));
      })
      .catch(() => {
        if (!cancelled) setWords([]);
      });
    return () => {
      cancelled = true;
    };
  }, [levels, users]);

  if (words && words.length === 0) return null;
  return (
    <div className="mt-4">
      <h3 className="text-sm font-medium text-ink">
        <Tr {...ui.componentWords} />
      </h3>
      {words === null ? (
        <p className="mt-2 min-h-12 text-sm text-muted">
          <Tr {...ui.wordsLoading} />
        </p>
      ) : (
        <WordPreview words={words} lang={lang} />
      )}
    </div>
  );
}

function WordPreview({ words, lang }: { words: ComponentWord[]; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const shown = open ? words : words.slice(0, WORD_PREVIEW);
  return (
    <>
      <ul className="mt-2 overflow-hidden rounded-2xl border border-line bg-card">
        {shown.map((row) => (
          <li key={`${row.word.w}-${row.word.k}`} className="border-b border-line px-3 py-2.5 last:border-b-0">
            <ComponentWordRow row={row} lang={lang} />
          </li>
        ))}
      </ul>
      {words.length > WORD_PREVIEW && !open ? (
        <button
          type="button"
          className="mt-2 flex min-h-11 w-full items-center justify-center rounded-2xl border border-line bg-card px-3 text-sm font-medium text-ink"
          onClick={() => setOpen(true)}
        >
          <Tr {...showAllPhrase(words.length)} />
        </button>
      ) : null}
    </>
  );
}

function ComponentWordRow({ row, lang }: { row: ComponentWord; lang: Lang }) {
  const french = lang === "fr" && row.word.fr;
  const gloss = french ? row.word.fr : row.word.en;
  const markEnglish = !french && lang !== "en" && Boolean(row.word.en);
  const carriers = new Set(row.carriers);
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="font-kanji text-lg leading-snug text-ink">
          {[...row.word.w].map((glyph, index) =>
            carriers.has(glyph) ? (
              <span key={`${glyph}-${index}`} className="text-seal">
                {glyph}
              </span>
            ) : (
              <span key={`${glyph}-${index}`}>{glyph}</span>
            ),
          )}
          {row.word.k ? <span className="ml-2 font-kanji text-sm text-muted">{row.word.k}</span> : null}
        </p>
        {gloss ? (
          <p className="mt-0.5 text-sm leading-snug text-ink">
            {gloss}
            {markEnglish ? (
              <span className="ml-1.5 align-middle text-[10px] font-semibold tracking-wide text-muted">EN</span>
            ) : null}
          </p>
        ) : null}
      </div>
      {row.word.lv ? (
        <span className="mt-1 shrink-0 rounded-full bg-seal-soft px-2 py-0.5 text-[10px] font-semibold tracking-wide text-seal">
          {row.word.lv}
        </span>
      ) : null}
    </div>
  );
}
