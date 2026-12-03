import { getRadical } from "@/lib/db";
import type { Kanji } from "@/lib/types";

/** Case- and accent-insensitive fold for French queries such as "Répos". */
export function foldSearch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function searchHaystack(kanji: Kanji): string {
  const fields = [kanji.char, ...kanji.meaningsFr];
  const radical = getRadical(kanji.radicalId);
  if (radical) {
    fields.push(radical.kangxiChar, radical.nameJa, radical.meaningFr);
    for (const form of radical.forms) {
      fields.push(form.char, form.nameJa);
    }
  }
  return foldSearch(fields.join("\n"));
}

/** Kanji character, radical (character, Japanese name, French meaning), or French meaning. Not readings. */
export function filterKanji(entries: Kanji[], query: string): Kanji[] {
  const needle = foldSearch(query.trim());
  if (!needle) return entries;
  return entries.filter((entry) => searchHaystack(entry).includes(needle));
}
