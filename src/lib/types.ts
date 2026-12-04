/** Schéma de src/data/radikan.json.
 *  Prêt pour la suite, sans écrans dédiés encore :
 *  - similar : kanji visuellement proches
 *  - compounds : mots
 *  - une pièce dont l'id est un kanji de la liste pourra plus tard ouvrir sa fiche
 */

export type Layout = "lr" | "tb" | "lb";

export type PartNode =
  | {
      ref: string;
      /** Cette pièce est le radical (部首). */
      radical?: boolean;
      /** Le radical est soudé dans cette pièce (ex. 乙 dans 乞). */
      containsRadical?: boolean;
    }
  | {
      layout: Layout;
      parts: PartNode[];
    };

export type RadicalForm = {
  id: string;
  char: string;
  nameJa: string;
  place: string;
};

export type Radical = {
  id: string;
  kangxi: number;
  kangxiChar: string;
  nameJa: string;
  meaningFr: string;
  meaningEn: string;
  meaningJa: string;
  strokes: number;
  forms: RadicalForm[];
};

export type KanjiComponent = {
  id: string;
  char: string;
  meaningFr: string;
  meaningEn: string;
  meaningJa: string;
  strokes?: number;
  noteFr?: string;
};

export type Compound = {
  word: string;
  reading: string;
  meaningFr: string;
};

export type Kanji = {
  char: string;
  meaningsFr: string[];
  meaningsEn: string[];
  meaningsJa: string[];
  on: string[];
  kun: string[];
  strokes: number;
  /** 1–6 école primaire, 8 secondaire, null hors jōyō. */
  grade: number | null;
  /** Niveau JLPT 1–5, ou null. */
  jlpt: number | null;
  radicalId: string;
  structure: { layout: Layout; parts: PartNode[] } | null;
  radicalNoteFr?: string;
  radicalNoteEn?: string;
  radicalNoteJa?: string;
  similar?: string[];
  compounds?: Compound[];
};

export type RadikanData = {
  version: number;
  radicals: Radical[];
  components: KanjiComponent[];
  kanji: Kanji[];
};

export type ResolvedPart = {
  ref: string;
  char: string;
  /** Japanese radical name, when this piece is a radical form. */
  nameJa: string | null;
  meaningFr: string;
  meaningEn: string;
  meaningJa: string;
  /** Kept for the existing French layout: radical name, or the French meaning. */
  title: string;
  subtitle: string;
  radical: boolean;
  containsRadical: boolean;
};
