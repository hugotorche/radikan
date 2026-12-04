import { allKanji, getRadical, isLayout, resolvePart } from "@/lib/db";
import type { KanjiWord, WordFile } from "@/lib/words";
import type { Kanji, PartNode } from "@/lib/types";

export type ComponentWord = {
  word: KanjiWord;
  carriers: string[];
};

const order = new Map(allKanji().map((kanji, index) => [kanji.char, index]));

function leaves(node: PartNode | Kanji["structure"]): Extract<PartNode, { ref: string }>[] {
  if (!node) return [];
  if (!isLayout(node)) return [node];
  return node.parts.flatMap((part) => leaves(part));
}

function push(map: Map<string, Kanji[]>, key: string, kanji: Kanji) {
  if (!key) return;
  const list = map.get(key);
  if (list) {
    if (!list.includes(kanji)) list.push(kanji);
  } else {
    map.set(key, [kanji]);
  }
}

const usersByKey = new Map<string, Kanji[]>();
for (const kanji of allKanji()) {
  push(usersByKey, kanji.char, kanji);
  const radical = getRadical(kanji.radicalId);
  if (radical) {
    push(usersByKey, radical.kangxiChar, kanji);
    for (const form of radical.forms) {
      push(usersByKey, form.char, kanji);
      push(usersByKey, form.id, kanji);
    }
  }
  for (const leaf of leaves(kanji.structure)) {
    push(usersByKey, leaf.ref, kanji);
    try {
      push(usersByKey, resolvePart(leaf).char, kanji);
    } catch {
      // An unknown piece still matches by its ref above.
    }
  }
}
for (const list of usersByKey.values()) {
  list.sort((a, b) => (order.get(a.char) ?? 0) - (order.get(b.char) ?? 0));
}

/** Kanji in the set that use this piece as their radical or as a component. */
export function kanjiUsingComponent(ref: string, char: string): Kanji[] {
  const seen = new Set<Kanji>();
  const found: Kanji[] = [];
  for (const key of [ref, char]) {
    for (const kanji of usersByKey.get(key) ?? []) {
      if (seen.has(kanji)) continue;
      seen.add(kanji);
      found.push(kanji);
    }
  }
  found.sort((a, b) => (order.get(a.char) ?? 0) - (order.get(b.char) ?? 0));
  return found;
}

const LEVEL_RANK: Record<string, number> = { N5: 0, N4: 1, N3: 2 };

/**
 * N5–N3 vocabulary that contains one of these kanji.
 * `files` are the already loaded per-level word files; nothing is fetched here.
 */
export function componentVocab(users: Kanji[], files: (WordFile | null | undefined)[]): ComponentWord[] {
  const userChars = new Set(users.map((kanji) => kanji.char));
  const best = new Map<string, ComponentWord & { sort: number }>();
  for (const file of files) {
    if (!file) continue;
    for (const kanji of users) {
      const rows = file[kanji.char];
      if (!rows) continue;
      rows.forEach((word, index) => {
        if (!word.lv || !(word.lv in LEVEL_RANK)) return;
        const carriers: string[] = [];
        for (const glyph of word.w) {
          if (userChars.has(glyph) && !carriers.includes(glyph)) carriers.push(glyph);
        }
        if (!carriers.length) return;
        const sort = Math.min(...carriers.map((glyph) => order.get(glyph) ?? 9999)) * 10000 + index;
        const key = `${word.w}\u0000${word.k}`;
        const prev = best.get(key);
        if (!prev) {
          best.set(key, { word, carriers, sort });
          return;
        }
        for (const glyph of carriers) {
          if (!prev.carriers.includes(glyph)) prev.carriers.push(glyph);
        }
        if (sort < prev.sort) prev.sort = sort;
        if (!prev.word.fr && word.fr) prev.word = word;
      });
    }
  }
  return [...best.values()].sort((a, b) => LEVEL_RANK[a.word.lv!] - LEVEL_RANK[b.word.lv!] || a.sort - b.sort);
}
