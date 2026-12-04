"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useLang } from "@/components/language-switch";
import { Tr } from "@/components/tr";
import { getKanji } from "@/lib/db";
import { showAllPhrase, ui, type Lang } from "@/lib/i18n";
import {
  cachedRelations,
  cachedWordFile,
  loadRelations,
  loadWordFile,
  type KanjiWord,
} from "@/lib/words";
import type { Kanji } from "@/lib/types";

const PREVIEW = 10;
const GROUPS = ["N5", "N4", "N3", "other"] as const;

export function KanjiDossier({ kanji }: { kanji: Kanji }) {
  return (
    <>
      <WordList kanji={kanji} />
      <UsedBy char={kanji.char} />
    </>
  );
}

function WordList({ kanji }: { kanji: Kanji }) {
  const lang = useLang();
  const primed = cachedWordFile(kanji.jlpt)?.[kanji.char];
  const [words, setWords] = useState<KanjiWord[] | null>(primed ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const ready = cachedWordFile(kanji.jlpt);
    if (ready) {
      setWords(ready[kanji.char] ?? []);
      setFailed(false);
      return;
    }
    let cancelled = false;
    setWords(null);
    setFailed(false);
    loadWordFile(kanji.jlpt)
      .then((file) => {
        if (!cancelled) setWords(file?.[kanji.char] ?? []);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [kanji.char, kanji.jlpt]);

  return (
    <section className="mt-8" aria-labelledby="kanji-words-title">
      <h2 id="kanji-words-title" className="text-xs font-semibold tracking-[0.14em] text-muted">
        <Tr {...ui.wordsTitle} />
      </h2>
      {words === null && !failed ? (
        <p className="mt-3 min-h-12 text-sm text-muted">
          <Tr {...ui.wordsLoading} />
        </p>
      ) : null}
      {words?.length ? (
        <div className="mt-3 flex flex-col gap-5">
          {GROUPS.map((group) => {
            const rows = words.filter((word) => (word.lv ?? "other") === group);
            if (!rows.length) return null;
            return <WordGroup key={group} group={group} rows={rows} kanji={kanji.char} lang={lang} />;
          })}
        </div>
      ) : null}
    </section>
  );
}

function WordGroup({
  group,
  rows,
  kanji,
  lang,
}: {
  group: (typeof GROUPS)[number];
  rows: KanjiWord[];
  kanji: string;
  lang: Lang;
}) {
  const [open, setOpen] = useState(false);
  const visible = open ? rows : rows.slice(0, PREVIEW);
  const title =
    group === "other" ? (
      <Tr {...ui.wordsOther} />
    ) : (
      <span>{group}</span>
    );
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-medium text-ink">{title}</h3>
        <p className="text-xs tabular-nums text-muted">{rows.length}</p>
      </div>
      <ul className="mt-2 overflow-hidden rounded-2xl border border-line bg-card">
        {visible.map((word) => (
          <li key={`${word.w}-${word.k}`} className="border-b border-line px-3 py-2.5 last:border-b-0">
            <WordRow word={word} kanji={kanji} lang={lang} />
          </li>
        ))}
      </ul>
      {rows.length > PREVIEW && !open ? (
        <button
          type="button"
          className="mt-2 flex min-h-11 w-full items-center justify-center rounded-2xl border border-line bg-card px-3 text-sm font-medium text-ink"
          onClick={() => setOpen(true)}
        >
          <Tr {...showAllPhrase(rows.length)} />
        </button>
      ) : null}
    </div>
  );
}

function WordRow({ word, kanji, lang }: { word: KanjiWord; kanji: string; lang: Lang }) {
  const french = lang === "fr" && word.fr;
  const gloss = french ? word.fr : word.en;
  const markEnglish = !french && lang !== "en" && Boolean(word.en);
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <p className="font-kanji text-lg leading-snug text-ink">
          <Highlighted word={word.w} kanji={kanji} />
          {word.k ? <span className="ml-2 font-kanji text-sm text-muted">{word.k}</span> : null}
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
      {word.lv ? (
        <span className="mt-1 shrink-0 rounded-full bg-seal-soft px-2 py-0.5 text-[10px] font-semibold tracking-wide text-seal">
          {word.lv}
        </span>
      ) : null}
    </div>
  );
}

function Highlighted({ word, kanji }: { word: string; kanji: string }) {
  if (!word.includes(kanji)) return word;
  const parts = word.split(kanji);
  return parts.map((part, index) => (
    <span key={`${part}-${index}`}>
      {part}
      {index < parts.length - 1 ? <span className="text-seal">{kanji}</span> : null}
    </span>
  ));
}

function UsedBy({ char }: { char: string }) {
  const primed = cachedRelations()?.[char]?.c;
  const [chars, setChars] = useState<string[] | null>(primed ?? null);

  useEffect(() => {
    const ready = cachedRelations();
    if (ready) {
      setChars(ready[char]?.c ?? []);
      return;
    }
    let cancelled = false;
    loadRelations()
      .then((relations) => {
        if (!cancelled) setChars(relations[char]?.c ?? []);
      })
      .catch(() => {
        if (!cancelled) setChars([]);
      });
    return () => {
      cancelled = true;
    };
  }, [char]);

  if (!chars?.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xs font-semibold tracking-[0.14em] text-muted">
        <Tr {...ui.usedBy} />
      </h2>
      <ul className="mt-3 flex flex-col gap-2">
        {chars.map((other) => {
          const entry = getKanji(other);
          return (
            <li key={other}>
              <Link
                href={`/kanji/${encodeURIComponent(other)}`}
                className="flex min-h-11 items-center gap-3 rounded-2xl border border-line bg-card px-3 py-2"
              >
                <span className="font-kanji text-2xl text-ink">{other}</span>
                {entry ? (
                  <span className="min-w-0 truncate text-sm text-ink">
                    <Tr fr={entry.meaningsFr[0]} en={entry.meaningsEn[0]} ja={entry.meaningsJa[0]} />
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
