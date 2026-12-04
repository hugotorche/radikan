import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Decomposition } from "@/components/decomposition";
import { KanjiFigure } from "@/components/kanji-figure";
import { Button } from "@/components/ui/button";
import { getRadical, radicalFormUsed, radicalPosition } from "@/lib/db";
import { buildFigure } from "@/lib/kanjivg";
import { formatKun, traitLabel } from "@/lib/format";
import type { Kanji } from "@/lib/types";

export function KanjiDetail({ kanji }: { kanji: Kanji }) {
  const radical = getRadical(kanji.radicalId);
  const form = radicalFormUsed(kanji);
  const position = radicalPosition(kanji);
  const figure = buildFigure(kanji);

  return (
    <article className="pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-10 flex items-center gap-1 bg-paper/90 px-2 py-2 backdrop-blur-md">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/" aria-label="Retour à la liste">
            <ChevronLeft />
          </Link>
        </Button>
        <p className="font-kanji text-xl">{kanji.char}</p>
      </header>

      <div className="px-5">
        <h1 className="sr-only">{kanji.char}</h1>
        <KanjiFigure kanji={kanji.char} figure={figure} />

        <p className="mt-5 text-center font-display text-[1.65rem] leading-tight text-ink">
          {kanji.meaningsFr[0]}
        </p>
        {kanji.meaningsFr.length > 1 ? (
          <p className="mt-1 text-center text-muted">{kanji.meaningsFr.slice(1).join(" · ")}</p>
        ) : null}
        <p className="mt-3 text-center text-sm text-muted">{traitLabel(kanji.strokes)}</p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <ReadingBlock label="On" values={kanji.on} />
          <ReadingBlock label="Kun" values={kanji.kun.map(formatKun)} empty="pas de kun" />
        </div>

        <section className="mt-8">
          <h2 className="text-xs font-semibold tracking-[0.16em] text-muted">DÉCOMPOSITION</h2>
          <div className="mt-3">
            {kanji.structure ? (
              <Decomposition node={kanji.structure} />
            ) : (
              <p className="rounded-3xl border border-dashed border-line bg-card px-4 py-5 text-sm leading-relaxed text-muted">
                Ce kanji ne se découpe pas en pièces. Le radical ci-dessous est sa clé de dictionnaire.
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
                <p className="text-[10px] font-semibold tracking-[0.16em] text-seal">RADICAL</p>
                <p className="font-kanji text-lg leading-tight text-ink">{form.nameJa}</p>
                <p className="text-sm text-ink">
                  Kangxi n° {radical.kangxi}
                  <span className="text-muted"> · {radical.meaningFr}</span>
                </p>
                <p className="text-xs text-muted">
                  {(position ?? "clé de dictionnaire") + " · " + traitLabel(radical.strokes)}
                </p>
              </div>
            </div>
            {kanji.radicalNoteFr ? (
              <p className="mt-3 text-sm leading-relaxed text-ink/80">{kanji.radicalNoteFr}</p>
            ) : null}
          </section>
        ) : null}

        <footer className="mt-8 text-center text-[11px] leading-relaxed text-muted">
          Tracés{" "}
          <a href="https://kanjivg.tagaini.net" className="underline">
            KanjiVG
          </a>{" "}
          (Ulrich Apel),{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/" className="underline">
            CC BY-SA 3.0
          </a>
          .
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
  label: string;
  values: string[];
  empty?: string;
}) {
  return (
    <div className="rounded-3xl border border-line bg-card px-3 py-3">
      <p className="text-[10px] font-semibold tracking-[0.16em] text-muted">{label.toUpperCase()}</p>
      {values.length ? (
        <ul className="mt-2 flex flex-col gap-1">
          {values.map((value) => (
            <li key={value} className="font-kanji text-lg leading-snug text-ink">
              {value}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      )}
    </div>
  );
}
