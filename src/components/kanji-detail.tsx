import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Decomposition } from "@/components/decomposition";
import { DocumentTitle } from "@/components/language-switch";
import { KanjiDossier } from "@/components/kanji-words";
import { KanjiFigure } from "@/components/kanji-figure";
import { Tr } from "@/components/tr";
import { Button } from "@/components/ui/button";
import { getRadical, radicalFormUsed, radicalPlace } from "@/lib/db";
import { kangxiPhrase, placePhrase, strokePhrase, ui } from "@/lib/i18n";
import { formatKun } from "@/lib/format";
import type { Kanji } from "@/lib/types";

export function KanjiDetail({ kanji }: { kanji: Kanji }) {
  const radical = getRadical(kanji.radicalId);
  const form = radicalFormUsed(kanji);
  const place = radicalPlace(kanji);
  const placeText = place ? placePhrase(place) : ui.dictionaryKey;

  return (
    <article className="pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <DocumentTitle
        fr={`${kanji.char} · ${kanji.meaningsFr[0]} · Radikan`}
        en={`${kanji.char} · ${kanji.meaningsEn[0]} · Radikan`}
        ja={`${kanji.char} · ${kanji.meaningsJa[0]} · Radikan`}
      />
      <header className="sticky top-[calc(env(safe-area-inset-top)+2.75rem)] z-20 flex items-center gap-1 bg-paper/90 px-2 py-2 backdrop-blur-md">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/">
            <span className="sr-only">
              <Tr {...ui.back} />
            </span>
            <ChevronLeft />
          </Link>
        </Button>
        <p className="font-kanji text-xl">{kanji.char}</p>
      </header>

      <div className="px-5">
        <h1 className="sr-only">{kanji.char}</h1>
        <KanjiFigure kanji={kanji} />

        <p className="mt-5 text-center font-display text-[1.65rem] leading-tight text-ink">
          <Tr fr={kanji.meaningsFr[0]} en={kanji.meaningsEn[0]} ja={kanji.meaningsJa[0]} />
        </p>
        {kanji.meaningsFr.length > 1 || kanji.meaningsEn.length > 1 || kanji.meaningsJa.length > 1 ? (
          <p className="mt-1 text-center text-muted">
            <Tr
              fr={kanji.meaningsFr.slice(1).join(" · ")}
              en={kanji.meaningsEn.slice(1).join(" · ")}
              ja={kanji.meaningsJa.slice(1).join(" · ")}
            />
          </p>
        ) : null}
        <p className="mt-3 text-center text-sm text-muted">
          <Tr {...strokePhrase(kanji.strokes)} />
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <ReadingBlock label={ui.on} values={kanji.on} />
          <ReadingBlock label={ui.kun} values={kanji.kun.map(formatKun)} empty={ui.noKun} />
        </div>

        <section className="mt-8">
          <h2 className="text-xs font-semibold tracking-[0.16em] text-muted">
            <Tr {...ui.decomposition} />
          </h2>
          <div className="mt-3">
            {kanji.structure ? (
              <Decomposition node={kanji.structure} />
            ) : (
              <p className="rounded-3xl border border-dashed border-line bg-card px-4 py-5 text-sm leading-relaxed text-muted">
                <Tr {...ui.noParts} />
              </p>
            )}
          </div>
        </section>

        {radical && form ? (
          <section className="mt-4 rounded-3xl border border-seal/30 bg-seal-soft px-4 py-4">
            <div className="flex items-center gap-4">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-card font-kanji text-4xl text-seal shadow-[inset_0_0_0_1px_rgba(194,65,45,0.25)]">
                {form.char}
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-seal">
                  <Tr {...ui.radical} />
                </p>
                <p className="font-kanji text-lg leading-tight text-ink">{form.nameJa}</p>
                <p className="text-sm text-ink">
                  <Tr {...kangxiPhrase(radical.kangxi)} />
                  <span className="text-muted">
                    {" · "}
                    <Tr fr={radical.meaningFr} en={radical.meaningEn} ja={radical.meaningJa} />
                  </span>
                </p>
                <p className="text-xs text-muted">
                  <Tr {...placeText} />
                  {" · "}
                  <Tr {...strokePhrase(radical.strokes)} />
                </p>
              </div>
            </div>
            {kanji.radicalNoteFr ? (
              <p className="mt-3 text-sm leading-relaxed text-ink/80">
                <Tr
                  fr={kanji.radicalNoteFr}
                  en={kanji.radicalNoteEn ?? kanji.radicalNoteFr}
                  ja={kanji.radicalNoteJa ?? kanji.radicalNoteFr}
                />
              </p>
            ) : null}
          </section>
        ) : null}

        <KanjiDossier kanji={kanji} />

        <footer className="mt-8 text-center text-[11px] leading-relaxed text-muted">
          <Tr {...ui.strokesCredit} />{" "}
          <a href="https://kanjivg.tagaini.net" className="underline">
            KanjiVG
          </a>{" "}
          (Ulrich Apel),{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" className="underline">
            CC BY-SA 3.0
          </a>
          . <Tr {...ui.sources} />
        </footer>
      </div>
    </article>
  );
}

function ReadingBlock({
  label,
  values,
  empty,
}: {
  label: { fr: string; en: string; ja: string };
  values: string[];
  empty?: { fr: string; en: string; ja: string };
}) {
  return (
    <div className="rounded-3xl border border-line bg-card px-3 py-3">
      <p className="text-[10px] font-semibold tracking-[0.16em] text-muted">
        <Tr fr={label.fr.toUpperCase()} en={label.en.toUpperCase()} ja={label.ja} />
      </p>
      {values.length ? (
        <ul className="mt-2 flex flex-col gap-1">
          {values.map((value) => (
            <li key={value} className="font-kanji text-lg leading-snug text-ink">
              {value}
            </li>
          ))}
        </ul>
      ) : empty ? (
        <p className="mt-2 text-sm text-muted">
          <Tr {...empty} />
        </p>
      ) : null}
    </div>
  );
}
