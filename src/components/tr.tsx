import { cn } from "@/lib/utils";
import type { Phrase } from "@/lib/i18n";

/** Renders every language. CSS shows the one matching html[lang], set before paint. */
export function Tr({ fr, en, ja, className }: Phrase & { className?: string }) {
  return (
    <>
      <span data-i18n="fr" lang="fr" className={className}>
        {fr}
      </span>
      <span data-i18n="en" lang="en" className={className}>
        {en}
      </span>
      <span data-i18n="ja" lang="ja" className={cn("font-kanji", className)}>
        {ja}
      </span>
    </>
  );
}
