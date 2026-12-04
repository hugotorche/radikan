"use client";

import { useEffect, useState } from "react";
import { ComponentUses } from "@/components/component-uses";
import { useLang } from "@/components/language-switch";
import { Tr } from "@/components/tr";
import { basePath } from "@/lib/base-path";
import { kangxiPhrase, ui } from "@/lib/i18n";
import type { KanjiFigure as KanjiFigureModel, KanjiZone } from "@/lib/kanji-figure-model";
import { buildFigure, kanjiSvgCode } from "@/lib/kanjivg";
import type { Kanji } from "@/lib/types";
import { cn } from "@/lib/utils";

const INK = "#1c1917";
const SEAL = "#c2412d";
const MUTED = "#b3a89a";

export function KanjiFigure({ kanji }: { kanji: Kanji }) {
  const lang = useLang();
  const [figure, setFigure] = useState<KanjiFigureModel | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    const code = kanjiSvgCode(kanji.char);
    let cancelled = false;
    setFigure(null);
    setSelectedId(null);
    fetch(`${basePath}/kanjivg/${code}.svg`)
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.text();
      })
      .then((svg) => {
        if (cancelled) return;
        const next = buildFigure(kanji, svg);
        setFigure(next);
        setSelectedId(next.defaultId);
      })
      .catch(() => {
        if (!cancelled) setFigure(null);
      });
    return () => {
      cancelled = true;
    };
  }, [kanji]);
  if (!figure || !selectedId) {
    return (
      <div>
        <div className="genko mx-auto grid aspect-square w-full max-w-[20.5rem] place-items-center">
          <span className="font-kanji text-[6.75rem] leading-none text-ink">{kanji.char}</span>
        </div>
        <ComponentCard zone={textZone(kanji)} kanji={kanji} />
      </div>
    );
  }
  const chips = figure.whole ? (figure.chips ?? []) : [];
  const choices = chips.length > 1 ? chips : figure.zones;
  const selected = choices.find((zone) => zone.id === selectedId) ?? choices[0];
  const ordered = figure.whole
    ? figure.zones
    : [...figure.zones.filter((zone) => zone.id !== selected.id), selected];

  return (
    <div>
      <div className="genko mx-auto aspect-square w-full max-w-[20.5rem] p-2">
        <svg
          viewBox="0 0 109 109"
          className="h-full w-full touch-manipulation"
          role="group"
          aria-label={`${ui.drawingOf[lang]} ${kanji}`}
          suppressHydrationWarning
        >
          {ordered.map((zone) => (
            <ZoneDrawing
              key={zone.id}
              zone={zone}
              kanji={kanji.char}
              whole={figure.whole}
              selected={zone.id === selected.id}
              onSelect={() => setSelectedId(zone.id)}
              lang={lang}
            />
          ))}
        </svg>
      </div>
      {figure.whole ? null : (
        <p className="mt-3 text-center text-xs text-muted">
          <Tr {...ui.touchPart} />
        </p>
      )}
      {chips.length > 1 ? (
        <div className="mt-3 flex flex-wrap justify-center gap-2" role="group" aria-label={ui.parts[lang]}>
          {chips.map((chip) => {
            const pressed = chip.id === selected.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={pressed}
                onClick={() => setSelectedId(chip.id)}
                className={cn(
                  "flex min-h-11 min-w-11 items-center justify-center rounded-full border px-3 font-kanji text-xl",
                  pressed ? "border-seal bg-seal-soft text-seal" : "border-line bg-card text-ink",
                )}
              >
                {chip.char}
              </button>
            );
          })}
        </div>
      ) : null}
      <ComponentCard zone={selected} kanji={kanji} />
    </div>
  );
}

function ZoneDrawing({
  zone,
  kanji,
  whole,
  selected,
  onSelect,
  lang,
}: {
  zone: KanjiZone;
  kanji: string;
  whole: boolean;
  selected: boolean;
  onSelect: () => void;
  lang: "fr" | "en" | "ja";
}) {
  const color = whole ? INK : selected ? SEAL : MUTED;
  const width = whole ? 3.4 : selected ? 4.4 : 3.1;
  const paths = zone.paths.map((d, index) => (
    <path
      key={`stroke-${index}`}
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ));

  if (whole) return <g>{paths}</g>;

  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      aria-label={
        zone.radical
          ? lang === "ja"
            ? `${zone.char}、${kanji}${ui.radicalOf.ja}`
            : `${zone.char}, ${ui.radicalOf[lang]} ${kanji}`
          : zone.char
      }
      suppressHydrationWarning
      className="cursor-pointer outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-seal"
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      {zone.paths.map((d, index) => (
        <path
          key={`hit-${index}`}
          d={d}
          fill="none"
          stroke="transparent"
          strokeWidth={22}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {paths}
    </g>
  );
}

function textZone(kanji: Kanji): KanjiZone {
  return {
    id: "pending",
    paths: [],
    char: kanji.char,
    nameJa: null,
    meaningFr: kanji.meaningsFr[0] ?? "",
    meaningEn: kanji.meaningsEn[0] ?? "",
    meaningJa: kanji.meaningsJa[0] ?? "",
    kangxi: null,
    radical: false,
    containsRadical: false,
    noteFr: null,
    noteEn: null,
    noteJa: null,
    others: [],
  };
}

function ComponentCard({ zone, kanji }: { zone: KanjiZone; kanji: Kanji }) {
  return (
    <section aria-live="polite" className={cn("mt-4 rounded-3xl border px-4 py-4", zone.radical || zone.containsRadical ? "border-seal/30 bg-seal-soft" : "border-line bg-card")}>
      <div className="flex items-center gap-4">
        <span
          className={cn(
            "grid size-16 shrink-0 place-items-center rounded-2xl bg-card font-kanji text-4xl shadow-[inset_0_0_0_1px_var(--line)]",
            zone.radical || zone.containsRadical ? "text-seal" : "text-ink",
          )}
        >
          {zone.char}
        </span>
        <div className="min-w-0">
          <p className={cn("text-[10px] font-semibold tracking-[0.16em]", zone.radical ? "text-seal" : "text-muted")}>
            <Tr {...(zone.radical ? ui.radical : ui.part)} />
          </p>
          {zone.nameJa ? <p className="font-kanji text-lg leading-tight text-ink">{zone.nameJa}</p> : null}
          <p className="text-sm text-ink">
            {zone.kangxi != null ? (
              <>
                <Tr {...kangxiPhrase(zone.kangxi)} />
                <span className="text-muted">
                  {" · "}
                  <Tr fr={zone.meaningFr} en={zone.meaningEn} ja={zone.meaningJa} />
                </span>
              </>
            ) : (
              <Tr fr={zone.meaningFr} en={zone.meaningEn} ja={zone.meaningJa} />
            )}
          </p>
        </div>
      </div>
      {zone.noteFr ? (
        <p className="mt-3 text-sm leading-relaxed text-ink/80">
          <Tr fr={zone.noteFr} en={zone.noteEn ?? zone.noteFr} ja={zone.noteJa ?? zone.noteFr} />
        </p>
      ) : null}
      {zone.id === "pending" ? null : <ComponentUses zone={zone} current={kanji.char} />}
    </section>
  );
}
