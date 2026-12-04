"use client";

import { createContext, useContext, useLayoutEffect, useState } from "react";
import { LANG_KEY, LANGS, type Lang, type Phrase, readLang, ui } from "@/lib/i18n";
import { Tr } from "@/components/tr";

const LangContext = createContext<Lang>("fr");

export function useLang(): Lang {
  return useContext(LangContext);
}

export function DocumentTitle({ fr, en, ja }: Phrase) {
  const lang = useLang();
  useLayoutEffect(() => {
    document.title = lang === "en" ? en : lang === "ja" ? ja : fr;
  }, [lang, fr, en, ja]);
  return null;
}

export function I18nShell({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>(readLang);

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function choose(next: Lang) {
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* private mode */
    }
    document.documentElement.lang = next;
    setLang(next);
  }

  return (
    <LangContext.Provider value={lang}>
      <div className="sticky top-0 z-30 border-b border-line bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="flex h-11 items-center justify-end px-3">
          <div role="radiogroup" aria-labelledby="lang-label" className="flex rounded-full border border-line bg-card p-0.5">
            <span id="lang-label" className="sr-only">
              <Tr {...ui.language} />
            </span>
            {LANGS.map((choice) => (
              <button
                key={choice}
                type="button"
                role="radio"
                data-lang-choice={choice}
                aria-checked={lang === choice}
                suppressHydrationWarning
                onClick={() => choose(choice)}
                className="h-9 min-w-11 rounded-full px-3 text-sm font-medium text-muted"
              >
                {choice === "ja" ? "日本語" : choice.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </div>
      {children}
    </LangContext.Provider>
  );
}
