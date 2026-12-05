import raw from "@/data/index.json";
import type { PlaceKey } from "./i18n";
import type {
  Kanji,
  KanjiComponent,
  PartNode,
  Radical,
  RadicalForm,
  RadikanData,
  ResolvedPart,
} from "./types";

type CompactIndex = {
  radicals: {
    id: string;
    n: number;
    c: string;
    y: string;
    fr: string;
    en: string;
    ja: string;
    s: number;
    f: { id: string; c: string; y: string }[];
  }[];
  components: { id: string; c: string; fr: string; en: string; ja: string }[];
  kanji: {
    c: string;
    lv: number | null;
    fr: string[];
    en: string[];
    ja: string[];
    on: string[];
    kun: string[];
    s: number;
    g: number | null;
    r: string;
    st: { l: "lr" | "tb" | "lb"; p: [string, number][] } | null;
    nf?: string;
    ne?: string;
    nj?: string;
  }[];
  /** Frequent radicals searchable by a short French or English sense. */
  rs?: { id: string; c: string[]; fr: string[]; en: string[] }[];
};

export type RadicalSense = {
  id: string;
  chars: string[];
  fr: string[];
  en: string[];
};

function expand(index: CompactIndex): RadikanData {
  const radicals: Radical[] = index.radicals.map((radical) => ({
    id: radical.id,
    kangxi: radical.n,
    kangxiChar: radical.c,
    nameJa: radical.y,
    meaningFr: radical.fr,
    meaningEn: radical.en,
    meaningJa: radical.ja,
    strokes: radical.s,
    forms: radical.f.map((form) => ({
      id: form.id,
      char: form.c,
      nameJa: form.y,
      place: "",
    })),
  }));
  const components: KanjiComponent[] = index.components.map((component) => ({
    id: component.id,
    char: component.c,
    meaningFr: component.fr,
    meaningEn: component.en,
    meaningJa: component.ja,
  }));
  const kanji: Kanji[] = index.kanji.map((row) => ({
    char: row.c,
    meaningsFr: row.fr,
    meaningsEn: row.en,
    meaningsJa: row.ja,
    on: row.on,
    kun: row.kun,
    strokes: row.s,
    grade: row.g,
    jlpt: row.lv,
    radicalId: row.r,
    structure: row.st
      ? {
          layout: row.st.l,
          parts: row.st.p.map(([ref, flag]) => ({
            ref,
            ...(flag === 1 ? { radical: true } : {}),
            ...(flag === 2 ? { containsRadical: true } : {}),
          })),
        }
      : null,
    ...(row.nf ? { radicalNoteFr: row.nf, radicalNoteEn: row.ne, radicalNoteJa: row.nj } : {}),
  }));
  return { version: 1, radicals, components, kanji };
}

const data = expand(raw as CompactIndex);

const radicalById = new Map(data.radicals.map((radical) => [radical.id, radical]));
const formById = new Map<string, { radical: Radical; form: RadicalForm }>();
for (const radical of data.radicals) {
  for (const form of radical.forms) {
    formById.set(form.id, { radical, form });
  }
}
const componentById = new Map(data.components.map((component) => [component.id, component]));
const kanjiByChar = new Map(data.kanji.map((kanji) => [kanji.char, kanji]));

export function allKanji(): Kanji[] {
  return data.kanji;
}

const senses: RadicalSense[] = ((raw as CompactIndex).rs ?? []).map((row) => ({
  id: row.id,
  chars: row.c,
  fr: row.fr,
  en: row.en,
}));

export function radicalSenses(): RadicalSense[] {
  return senses;
}

export function getKanji(char: string): Kanji | undefined {
  return kanjiByChar.get(char);
}

export function getRadical(id: string): Radical | undefined {
  return radicalById.get(id);
}

export function getComponent(id: string): KanjiComponent | undefined {
  return componentById.get(id);
}

/** Label for a KanjiVG element: this kanji's radical, a known part, or the character. */
export function partLabel(
  char: string,
  radicalId: string,
): {
  ref: string;
  nameJa: string | null;
  meaningFr: string;
  meaningEn: string;
  meaningJa: string;
  kangxi: number | null;
} {
  const own = radicalById.get(radicalId);
  const ownForm = own?.forms.find((form) => form.char === char);
  if (own && ownForm) {
    return {
      ref: ownForm.id,
      nameJa: ownForm.nameJa,
      meaningFr: own.meaningFr,
      meaningEn: own.meaningEn,
      meaningJa: own.meaningJa,
      kangxi: own.kangxi,
    };
  }
  for (const component of componentById.values()) {
    if (component.char === char) {
      return {
        ref: component.id,
        nameJa: null,
        meaningFr: component.meaningFr,
        meaningEn: component.meaningEn,
        meaningJa: component.meaningJa,
        kangxi: null,
      };
    }
  }
  const named = kanjiByChar.get(char);
  if (named) {
    return {
      ref: char,
      nameJa: null,
      meaningFr: named.meaningsFr[0] ?? char,
      meaningEn: named.meaningsEn[0] ?? char,
      meaningJa: named.meaningsJa[0] ?? char,
      kangxi: null,
    };
  }
  for (const radical of radicalById.values()) {
    const form = radical.forms.find((item) => item.char === char);
    if (form) {
      return {
        ref: form.id,
        nameJa: form.nameJa,
        meaningFr: radical.meaningFr,
        meaningEn: radical.meaningEn,
        meaningJa: radical.meaningJa,
        kangxi: null,
      };
    }
  }
  return { ref: char, nameJa: null, meaningFr: char, meaningEn: char, meaningJa: char, kangxi: null };
}

export function isLayout(node: PartNode): node is { layout: "lr" | "tb" | "lb"; parts: PartNode[] } {
  return "layout" in node;
}

export function resolvePart(node: PartNode): ResolvedPart {
  if (isLayout(node)) {
    throw new Error("Résolution demandée sur un groupe, pas une pièce.");
  }
  const radicalHit = formById.get(node.ref);
  if (radicalHit) {
    return {
      ref: node.ref,
      char: radicalHit.form.char,
      nameJa: radicalHit.form.nameJa,
      meaningFr: radicalHit.radical.meaningFr,
      meaningEn: radicalHit.radical.meaningEn,
      meaningJa: radicalHit.radical.meaningJa,
      title: radicalHit.form.nameJa,
      subtitle: radicalHit.radical.meaningFr,
      radical: Boolean(node.radical),
      containsRadical: Boolean(node.containsRadical),
    };
  }
  const component = componentById.get(node.ref);
  if (component) {
    return {
      ref: node.ref,
      char: component.char,
      nameJa: null,
      meaningFr: component.meaningFr,
      meaningEn: component.meaningEn,
      meaningJa: component.meaningJa,
      title: component.meaningFr,
      subtitle: "",
      radical: Boolean(node.radical),
      containsRadical: Boolean(node.containsRadical),
    };
  }
  const kanji = kanjiByChar.get(node.ref);
  if (kanji) {
    return {
      ref: node.ref,
      char: kanji.char,
      nameJa: null,
      meaningFr: kanji.meaningsFr[0] ?? node.ref,
      meaningEn: kanji.meaningsEn[0] ?? node.ref,
      meaningJa: kanji.meaningsJa[0] ?? node.ref,
      title: kanji.meaningsFr[0] ?? node.ref,
      subtitle: "",
      radical: Boolean(node.radical),
      containsRadical: Boolean(node.containsRadical),
    };
  }
  throw new Error(`Pièce inconnue : ${node.ref}`);
}

/** Where the radical sits in the drawing. Phrases live in the language file. */
export function radicalPlace(kanji: Kanji): PlaceKey | null {
  if (!kanji.structure) return null;
  return locateRadical(kanji.structure);
}

function locateRadical(
  node: PartNode,
  parent?: { layout: "lr" | "tb" | "lb"; index: number },
): PlaceKey | null {
  if (!isLayout(node)) {
    if (!node.radical && !node.containsRadical) return null;
    if (node.containsRadical) return parent ? insidePlace(sidePlace(parent)) : "inside";
    if (!parent) return null;
    return sidePlace(parent);
  }
  for (let index = 0; index < node.parts.length; index += 1) {
    const found = locateRadical(node.parts[index], { layout: node.layout, index });
    if (found) return found;
  }
  return null;
}

function sidePlace(parent: { layout: "lr" | "tb" | "lb"; index: number }): PlaceKey {
  if (parent.layout === "tb") return parent.index === 0 ? "top" : "bottom";
  if (parent.layout === "lr") return parent.index === 0 ? "left" : "right";
  return "left-bottom";
}

function insidePlace(side: PlaceKey): PlaceKey {
  if (side === "left") return "inside-left";
  if (side === "right") return "inside-right";
  if (side === "top") return "inside-top";
  if (side === "bottom") return "inside-bottom";
  if (side === "left-bottom") return "inside-left-bottom";
  return "inside";
}

export function radicalFormUsed(kanji: Kanji): RadicalForm | undefined {
  const radical = radicalById.get(kanji.radicalId);
  if (!radical) return undefined;
  const marked = findMarked(kanji.structure);
  if (marked && !isLayout(marked)) {
    const hit = formById.get(marked.ref);
    if (hit && hit.radical.id === kanji.radicalId) return hit.form;
  }
  return radical.forms[0];
}

function findMarked(node: Kanji["structure"] | PartNode | null): PartNode | null {
  if (!node) return null;
  if (!isLayout(node)) {
    return node.radical || node.containsRadical ? node : null;
  }
  for (const part of node.parts) {
    const found = findMarked(part);
    if (found) return found;
  }
  return null;
}

export const STUDY_KANJI = [
  "乾",
  "到",
  "求",
  "軽",
  "若",
  "与",
  "伝",
  "際",
  "警",
  "察",
  "迷",
  "送",
  "教",
  "数",
  "休",
  "持",
  "話",
] as const;

export function validateData(): string[] {
  const errors: string[] = [];
  const chars = new Set(data.kanji.map((kanji) => kanji.char));
  for (const char of STUDY_KANJI) {
    if (!chars.has(char)) errors.push(`Kanji d'origine manquant : ${char}`);
  }
  const seen = new Set<string>();
  for (const kanji of data.kanji) {
    if (seen.has(kanji.char)) errors.push(`Doublon : ${kanji.char}`);
    seen.add(kanji.char);
    if (!kanji.meaningsFr.length) errors.push(`${kanji.char} : sens manquant`);
    if (!kanji.meaningsEn.length) errors.push(`${kanji.char} : sens anglais manquant`);
    if (!kanji.meaningsJa.length) errors.push(`${kanji.char} : sens japonais manquant`);
    if (kanji.radicalNoteFr && (!kanji.radicalNoteEn || !kanji.radicalNoteJa)) {
      errors.push(`${kanji.char} : note non traduite`);
    }
    if (!kanji.on.length && !kanji.kun.length) errors.push(`${kanji.char} : aucune lecture`);
    if (kanji.strokes < 1) errors.push(`${kanji.char} : traits invalides`);
    const radical = radicalById.get(kanji.radicalId);
    if (!radical) errors.push(`${kanji.char} : radical inconnu ${kanji.radicalId}`);
    const flags = collectFlags(kanji.structure);
    if (kanji.structure) {
      try {
        walk(kanji.structure, kanji, radical, errors);
      } catch (error) {
        errors.push(`${kanji.char} : ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    if (flags.radical > 1) errors.push(`${kanji.char} : plusieurs pièces marquées radical`);
    if (flags.contains > 0 && flags.radical > 0) {
      errors.push(`${kanji.char} : radical à la fois pièce et contenu`);
    }
  }
  for (const radical of data.radicals) {
    if (!data.kanji.some((kanji) => kanji.radicalId === radical.id)) {
      errors.push(`Radical inutilisé : ${radical.id}`);
    }
    if (!radical.meaningEn || !radical.meaningJa) errors.push(`Radical non traduit : ${radical.id}`);
  }
  for (const component of data.components) {
    if (!component.meaningEn || !component.meaningJa) errors.push(`Pièce non traduite : ${component.id}`);
  }
  return errors;
}

function collectFlags(node: Kanji["structure"] | PartNode | null): { radical: number; contains: number } {
  if (!node) return { radical: 0, contains: 0 };
  if (!isLayout(node)) {
    return { radical: node.radical ? 1 : 0, contains: node.containsRadical ? 1 : 0 };
  }
  return node.parts.reduce(
    (total, part) => {
      const next = collectFlags(part);
      return { radical: total.radical + next.radical, contains: total.contains + next.contains };
    },
    { radical: 0, contains: 0 },
  );
}

function walk(node: PartNode, kanji: Kanji, radical: Radical | undefined, errors: string[]) {
  if (isLayout(node)) {
    if (node.layout === "lb" && node.parts.length !== 2) {
      errors.push(`${kanji.char} : le shinnyō attend 2 pièces`);
    }
    if ((node.layout === "lr" || node.layout === "tb") && node.parts.length !== 2) {
      errors.push(`${kanji.char} : ${node.layout} attend 2 pièces`);
    }
    for (const part of node.parts) walk(part, kanji, radical, errors);
    return;
  }
  const resolved = resolvePart(node);
  if (node.radical) {
    const hit = formById.get(node.ref);
    if (!hit || hit.radical.id !== kanji.radicalId) {
      errors.push(`${kanji.char} : la pièce radicale ${node.ref} n'appartient pas à ${kanji.radicalId}`);
    }
  }
  if (!resolved.char) errors.push(`${kanji.char} : pièce vide ${node.ref}`);
  if (radical && node.radical && !radical.forms.some((form) => form.id === node.ref)) {
    errors.push(`${kanji.char} : forme radicale inconnue ${node.ref}`);
  }
}
