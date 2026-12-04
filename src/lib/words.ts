export type KanjiWord = {
  w: string;
  k: string;
  en: string;
  fr: string;
  lv: "N5" | "N4" | "N3" | null;
};

export type WordFile = Record<string, KanjiWord[]>;

export type Relations = Record<string, { c: string[]; r: string[] }>;

type LevelFile = "n5" | "n4" | "n3" | "n2";

const loaders: Record<LevelFile, () => Promise<WordFile>> = {
  n5: () => import("@/data/words/n5.json").then((mod) => mod.default as WordFile),
  n4: () => import("@/data/words/n4.json").then((mod) => mod.default as WordFile),
  n3: () => import("@/data/words/n3.json").then((mod) => mod.default as WordFile),
  n2: () => import("@/data/words/n2.json").then((mod) => mod.default as WordFile),
};

const files = new Map<LevelFile, WordFile>();
const inflight = new Map<LevelFile, Promise<WordFile>>();

export function wordFileKey(level: number | null): LevelFile | null {
  if (level === 5) return "n5";
  if (level === 4) return "n4";
  if (level === 3) return "n3";
  if (level === 2) return "n2";
  return null;
}

export function cachedWordFile(level: number | null): WordFile | undefined {
  const key = wordFileKey(level);
  return key ? files.get(key) : undefined;
}

export function loadWordFile(level: number | null): Promise<WordFile | null> {
  const key = wordFileKey(level);
  if (!key) return Promise.resolve(null);
  const ready = files.get(key);
  if (ready) return Promise.resolve(ready);
  let pending = inflight.get(key);
  if (!pending) {
    pending = loaders[key]().then((data) => {
      files.set(key, data);
      return data;
    });
    inflight.set(key, pending);
  }
  return pending;
}

let relationsReady: Relations | undefined;
let relationsInflight: Promise<Relations> | undefined;

export function cachedRelations(): Relations | undefined {
  return relationsReady;
}

export function loadRelations(): Promise<Relations> {
  if (relationsReady) return Promise.resolve(relationsReady);
  if (!relationsInflight) {
    relationsInflight = import("@/data/relations.json").then((mod) => {
      relationsReady = mod.default as Relations;
      return relationsReady;
    });
  }
  return relationsInflight;
}
