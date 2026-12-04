import { DocumentTitle } from "@/components/language-switch";
import { KanjiSearchList } from "@/components/kanji-search-list";
import { Tr } from "@/components/tr";
import { ui } from "@/lib/i18n";

export default function HomePage() {
  return (
    <main className="pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5">
      <DocumentTitle fr="Radikan" en="Radikan" ja="Radikan" />
      <header className="px-5 pb-5">
        <p className="text-[11px] font-semibold tracking-[0.18em] text-seal">
          <Tr {...ui.study} />
        </p>
        <h1 className="mt-1 font-display text-4xl tracking-tight text-ink">Radikan</h1>
        <p className="mt-2 max-w-[18rem] text-sm leading-relaxed text-muted">
          <Tr {...ui.listIntro} />
        </p>
      </header>
      <KanjiSearchList />
      <p className="px-5 pt-6 pb-2 text-center text-[11px] leading-relaxed text-muted">
        <Tr {...ui.sources} />
      </p>
    </main>
  );
}
