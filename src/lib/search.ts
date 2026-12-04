import { getRadical, isLayout, resolvePart } from "@/lib/db";
import type { Lang } from "@/lib/i18n";
import type { Kanji, PartNode } from "@/lib/types";

/** Case- and accent-insensitive fold. Hiragana and katakana compare equal. */
export function foldSearch(value: string): string {
  const hiragana = value.replace(/[\u30a1-\u30f6]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0x60),
  );
  return hiragana.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function meanings(kanji: Kanji, lang: Lang): string[] {
  if (lang === "en") return kanji.meaningsEn;
  if (lang === "ja") return kanji.meaningsJa;
  return kanji.meaningsFr;
}

function radicalMeaning(lang: Lang, fr: string, en: string, ja: string): string {
  if (lang === "en") return en;
  if (lang === "ja") return ja;
  return fr;
}

function leaves(node: Kanji["structure"] | PartNode | null): PartNode[] {
  if (!node) return [];
  if (!isLayout(node)) return [node];
  return node.parts.flatMap((part) => leaves(part));
}

function readingFields(kanji: Kanji): string[] {
  const fields = [...kanji.on];
  for (const kun of kanji.kun) {
    fields.push(kun);
    const [stem, okurigana] = kun.split(".");
    if (!stem) continue;
    fields.push(stem);
    if (okurigana) fields.push(`${stem}${okurigana}`);
  }
  return fields;
}

function searchHaystack(kanji: Kanji, lang: Lang): string {
  const fields = [kanji.char, ...meanings(kanji, lang)];
  const radical = getRadical(kanji.radicalId);
  if (radical) {
    fields.push(
      radical.kangxiChar,
      radical.nameJa,
      radicalMeaning(lang, radical.meaningFr, radical.meaningEn, radical.meaningJa),
    );
    for (const form of radical.forms) fields.push(form.char, form.nameJa);
  }
  for (const leaf of leaves(kanji.structure)) {
    fields.push(resolvePart(leaf).char);
  }
  if (lang === "ja") fields.push(...readingFields(kanji));
  return foldSearch(fields.join("\n"));
}

/** Character, radical or component character, radical name, and meanings in `lang`. Readings only in Japanese. */
export function filterKanji(entries: Kanji[], query: string, lang: Lang): Kanji[] {
  const needle = foldSearch(query.trim());
  if (!needle) return entries;
  return entries.filter((entry) => searchHaystack(entry, lang).includes(needle));
}
