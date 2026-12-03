import Link from "next/link";
import { allKanji } from "@/lib/db";
import { readingLine } from "@/lib/format";

export default function HomePage() {
  const kanji = allKanji();

  return (
    <main className="pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))]">
      <header className="px-5 pb-5">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-seal">ÉTUDE</p>
        <h1 className="mt-1 font-display text-4xl tracking-tight text-ink">Radikan</h1>
        <p className="mt-2 max-w-[18rem] text-sm leading-relaxed text-muted">
          Dix-sept kanji, lus par leurs pièces. Le radical est en rouge.
        </p>
      </header>
      <ul className="border-t border-line">
        {kanji.map((entry) => (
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
    </main>
  );
}
