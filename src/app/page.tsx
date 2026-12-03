import { KanjiSearchList } from "@/components/kanji-search-list";

export default function HomePage() {
  return (
    <main className="pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.75rem,env(safe-area-inset-top))]">
      <header className="px-5 pb-5">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-seal">ÉTUDE</p>
        <h1 className="mt-1 font-display text-4xl tracking-tight text-ink">Radikan</h1>
        <p className="mt-2 max-w-[18rem] text-sm leading-relaxed text-muted">
          Dix-sept kanji, lus par leurs pièces. Le radical est en rouge.
        </p>
      </header>
      <KanjiSearchList />
    </main>
  );
}
