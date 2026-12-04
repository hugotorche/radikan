export type Lang = "fr" | "en" | "ja";

export const LANGS: Lang[] = ["fr", "en", "ja"];

export const LANG_KEY = "radikan-lang";

export type Phrase = { fr: string; en: string; ja: string };

export type PlaceKey =
  | "left"
  | "right"
  | "top"
  | "bottom"
  | "left-bottom"
  | "inside-left"
  | "inside-right"
  | "inside-top"
  | "inside-bottom"
  | "inside-left-bottom"
  | "inside";

export const ui = {
  study: { fr: "ÉTUDE", en: "STUDY", ja: "学習" },
  listIntro: {
    fr: "Des kanji, lus par leurs pièces. Le radical est en rouge.",
    en: "Kanji, read by their parts. The radical is in red.",
    ja: "漢字を、部品で読む。部首は赤。",
  },
  sources: {
    fr: "Sens : EDRDG (KANJIDIC2, JMdict), CC BY-SA 4.0. Niveaux : Jonathan Waller, CC BY.",
    en: "Meanings: EDRDG (KANJIDIC2, JMdict), CC BY-SA 4.0. Levels: Jonathan Waller, CC BY.",
    ja: "語義：EDRDG（KANJIDIC2、JMdict）、CC BY-SA 4.0。級：Jonathan Waller、CC BY。",
  },
  searchLabel: {
    fr: "Rechercher un kanji, un radical ou un sens",
    en: "Search by kanji, radical, or meaning",
    ja: "漢字・部首・意味で検索",
  },
  searchPlaceholder: {
    fr: "Kanji, radical ou sens",
    en: "Kanji, radical, or meaning",
    ja: "漢字・部首・意味",
  },
  clear: { fr: "Effacer", en: "Clear", ja: "消去" },
  noResults: { fr: "Aucun résultat", en: "No results", ja: "該当なし" },
  back: { fr: "Retour à la liste", en: "Back to the list", ja: "一覧へ" },
  on: { fr: "On", en: "On", ja: "音" },
  kun: { fr: "Kun", en: "Kun", ja: "訓" },
  noKun: { fr: "pas de kun", en: "no kun reading", ja: "訓なし" },
  decomposition: { fr: "DÉCOMPOSITION", en: "BREAKDOWN", ja: "分解" },
  parts: { fr: "Pièces", en: "Parts", ja: "部品" },
  noParts: {
    fr: "Ce kanji ne se découpe pas en pièces. Le radical ci-dessous est sa clé de dictionnaire.",
    en: "This kanji does not split into parts. The radical below is its dictionary key.",
    ja: "この漢字は部品に分かれない。下の部首は字典の分類。",
  },
  radical: { fr: "RADICAL", en: "RADICAL", ja: "部首" },
  radicalMark: { fr: "部首", en: "RADICAL", ja: "部首" },
  radicalInside: { fr: "RADICAL DEDANS", en: "RADICAL INSIDE", ja: "部首を含む" },
  part: { fr: "PIÈCE", en: "PART", ja: "部品" },
  dictionaryKey: { fr: "clé de dictionnaire", en: "dictionary key", ja: "字典のキー" },
  touchPart: {
    fr: "Touchez une pièce du dessin.",
    en: "Tap a part of the drawing.",
    ja: "字の部品をタップ。",
  },
  otherKanji: {
    fr: "Kanji avec ce composant",
    en: "Kanji with this component",
    ja: "この部品の漢字",
  },
  componentWords: {
    fr: "Mots avec ce composant",
    en: "Words with this component",
    ja: "この部品を使う言葉",
  },
  thisKanji: { fr: "ici", en: "this", ja: "これ" },
  noOtherKanji: {
    fr: "Aucun autre kanji de la liste.",
    en: "No other kanji in this list.",
    ja: "この一覧には他にない。",
  },
  wholeNote: {
    fr: "Ce radical est la clé de dictionnaire : le dessin n'est pas découpé en pièces.",
    en: "This radical is the dictionary key: the drawing is not split into parts.",
    ja: "この部首は字典の分類で、字形は部品に分かれない。",
  },
  strokesCredit: { fr: "Tracés", en: "Strokes from", ja: "字形データ：" },
  notFoundTitle: {
    fr: "Ce kanji n'est pas dans la liste.",
    en: "This kanji is not in the list.",
    ja: "この漢字は一覧にありません。",
  },
  notFoundBody: {
    fr: "Les fiches de cette version sont sur l'accueil.",
    en: "The entries in this version are on the home page.",
    ja: "この版の漢字は最初のページにある。",
  },
  language: { fr: "Langue", en: "Language", ja: "言語" },
  drawingOf: { fr: "Dessin de", en: "Drawing of", ja: "字形：" },
  radicalOf: { fr: "radical de", en: "radical of", ja: "の部首" },
  wordsTitle: { fr: "Mots avec ce kanji", en: "Words", ja: "この漢字を使う言葉" },
  wordsLoading: { fr: "Chargement des mots…", en: "Loading words…", ja: "言葉を読み込み中…" },
  wordsOther: { fr: "Autres mots courants", en: "Other common words", ja: "その他のよく使う言葉" },
  usedBy: { fr: "Kanji qui l'utilisent", en: "Kanji that use it", ja: "これを使う漢字" },
} satisfies Record<string, Phrase>;

export function showAllPhrase(count: number): Phrase {
  return {
    fr: `Voir tout (${count})`,
    en: `Show all (${count})`,
    ja: `すべて見る（${count}）`,
  };
}

const places: Record<PlaceKey, Phrase> = {
  left: { fr: "à gauche", en: "on the left", ja: "左" },
  right: { fr: "à droite", en: "on the right", ja: "右" },
  top: { fr: "en haut", en: "at the top", ja: "上" },
  bottom: { fr: "en bas", en: "at the bottom", ja: "下" },
  "left-bottom": { fr: "à gauche et en bas", en: "on the left and at the bottom", ja: "左下" },
  "inside-left": { fr: "dans la pièce à gauche", en: "inside the part on the left", ja: "左の部品の中" },
  "inside-right": { fr: "dans la pièce à droite", en: "inside the part on the right", ja: "右の部品の中" },
  "inside-top": { fr: "dans la pièce en haut", en: "inside the top part", ja: "上の部品の中" },
  "inside-bottom": { fr: "dans la pièce en bas", en: "inside the bottom part", ja: "下の部品の中" },
  "inside-left-bottom": {
    fr: "dans la pièce à gauche et en bas",
    en: "inside the part on the left and at the bottom",
    ja: "左下の部品の中",
  },
  inside: { fr: "dans le caractère", en: "inside the character", ja: "字の中" },
};

export function placePhrase(key: PlaceKey): Phrase {
  return places[key];
}

export function strokePhrase(count: number): Phrase {
  return {
    fr: count <= 1 ? "1 trait" : `${count} traits`,
    en: count <= 1 ? "1 stroke" : `${count} strokes`,
    ja: `${count}画`,
  };
}

export function kangxiPhrase(number: number): Phrase {
  return {
    fr: `Kangxi n° ${number}`,
    en: `Kangxi no. ${number}`,
    ja: `康煕 ${number}`,
  };
}

export function isLang(value: string | null | undefined): value is Lang {
  return value === "fr" || value === "en" || value === "ja";
}

/** Primary browser language, or French when it is neither fr, en, nor ja. */
export function langFromNavigator(value: string | undefined): Lang {
  const nav = (value || "").toLowerCase();
  if (nav.startsWith("ja")) return "ja";
  if (nav.startsWith("en")) return "en";
  if (nav.startsWith("fr")) return "fr";
  return "fr";
}

export function readLang(): Lang {
  if (typeof document === "undefined") return "fr";
  return isLang(document.documentElement.lang) ? document.documentElement.lang : "fr";
}

export const LANG_BOOT = `(function(){var key=${JSON.stringify(LANG_KEY)};var lang="fr";try{var saved=localStorage.getItem(key);if(saved==="fr"||saved==="en"||saved==="ja"){lang=saved;}else{var nav=String((navigator.languages&&navigator.languages[0])||navigator.language||"").toLowerCase();if(nav.indexOf("ja")===0)lang="ja";else if(nav.indexOf("en")===0)lang="en";else if(nav.indexOf("fr")===0)lang="fr";}}catch(e){}document.documentElement.lang=lang;})();`;
