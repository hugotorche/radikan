import { allKanji, getRadical, isLayout, partLabel, resolvePart } from "@/lib/db";
import { ui } from "@/lib/i18n";
import type { KanjiFigure, KanjiZone } from "@/lib/kanji-figure-model";
import type { Kanji, PartNode } from "@/lib/types";

export type { KanjiFigure, KanjiZone };

type XmlNode = {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
};

function positionIndex(layout: "lr" | "tb" | "lb", position: string | undefined): number | null {
  if (!position) return null;
  if (layout === "lr") {
    if (position === "left") return 0;
    if (position === "right") return 1;
  }
  if (layout === "tb") {
    if (position === "top") return 0;
    if (position === "bottom") return 1;
  }
  if (layout === "lb") {
    if (position === "nyoc") return 0;
    if (position === "nyo") return 1;
  }
  return null;
}

function parseAttrs(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([A-Za-z0-9:_-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source))) attrs[match[1]] = match[2];
  return attrs;
}

function parseSvg(source: string): XmlNode {
  const withoutNoise = source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!DOCTYPE[\s\S]*?]>/, "");
  const root: XmlNode = { tag: "root", attrs: {}, children: [] };
  const stack = [root];
  const re = /<(\/?)([A-Za-z0-9:_-]+)([^>]*?)(\/?)>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(withoutNoise))) {
    const closing = match[1] === "/";
    const tag = match[2];
    const selfClosing = match[4] === "/";
    if (closing) {
      stack.pop();
      continue;
    }
    const node: XmlNode = { tag, attrs: parseAttrs(match[3]), children: [] };
    stack[stack.length - 1].children.push(node);
    if (!selfClosing) stack.push(node);
  }
  return root;
}

function attr(node: XmlNode, name: string): string | undefined {
  return node.attrs[name] ?? node.attrs[`kvg:${name}`];
}

function strokePaths(node: XmlNode): string[] {
  const found: string[] = [];
  if (node.tag === "path" && node.attrs.d && (node.attrs.id ?? "").includes("-s")) {
    found.push(node.attrs.d);
  }
  for (const child of node.children) found.push(...strokePaths(child));
  return found;
}

function leafRefs(node: PartNode | null): string[] {
  if (!node) return [];
  if (!isLayout(node)) return [node.ref];
  return node.parts.flatMap((part) => leafRefs(part));
}

function othersSharing(kanji: Kanji, ref: string, radical: boolean): KanjiZone["others"] {
  return allKanji()
    .filter((other) => {
      if (other.char === kanji.char) return false;
      const sameRef = leafRefs(other.structure).includes(ref);
      const sameRadical = radical && other.radicalId === kanji.radicalId;
      return sameRef || sameRadical;
    })
    .map((other) => ({
      char: other.char,
      meaningFr: other.meaningsFr[0] ?? "",
      meaningEn: other.meaningsEn[0] ?? "",
      meaningJa: other.meaningsJa[0] ?? "",
    }));
}

function zoneFromPart(kanji: Kanji, part: PartNode, paths: string[]): KanjiZone {
  if (isLayout(part)) throw new Error(`${kanji.char} : une pièce de premier niveau est un groupe`);
  const resolved = resolvePart(part);
  const radicalEntry = part.radical || part.containsRadical ? getRadical(kanji.radicalId) : undefined;
  const form = radicalEntry?.forms.find((item) => item.id === part.ref);
  const isRadicalPiece = Boolean(part.radical);
  return {
    id: part.ref,
    paths,
    char: resolved.char,
    nameJa: form?.nameJa ?? (isRadicalPiece ? (radicalEntry?.nameJa ?? null) : null),
    meaningFr: resolved.meaningFr,
    meaningEn: resolved.meaningEn,
    meaningJa: resolved.meaningJa,
    kangxi: isRadicalPiece ? (radicalEntry?.kangxi ?? null) : null,
    radical: isRadicalPiece,
    containsRadical: Boolean(part.containsRadical),
    noteFr: part.containsRadical ? (kanji.radicalNoteFr ?? null) : null,
    noteEn: part.containsRadical ? (kanji.radicalNoteEn ?? null) : null,
    noteJa: part.containsRadical ? (kanji.radicalNoteJa ?? null) : null,
    others: othersSharing(kanji, part.ref, isRadicalPiece),
  };
}

function wholeFigure(kanji: Kanji, paths: string[]): KanjiFigure {
  const radical = getRadical(kanji.radicalId);
  const form = radical?.forms[0];
  const zone: KanjiZone = {
    id: "whole",
    paths,
    char: form?.char ?? kanji.char,
    nameJa: form?.nameJa ?? radical?.nameJa ?? null,
    meaningFr: radical?.meaningFr ?? kanji.meaningsFr[0] ?? "",
    meaningEn: radical?.meaningEn ?? kanji.meaningsEn[0] ?? "",
    meaningJa: radical?.meaningJa ?? kanji.meaningsJa[0] ?? "",
    kangxi: radical?.kangxi ?? null,
    radical: true,
    containsRadical: false,
    noteFr: kanji.radicalNoteFr ?? ui.wholeNote.fr,
    noteEn: kanji.radicalNoteEn ?? ui.wholeNote.en,
    noteJa: kanji.radicalNoteJa ?? ui.wholeNote.ja,
    others: radical
      ? allKanji()
          .filter((other) => other.char !== kanji.char && other.radicalId === kanji.radicalId)
          .map((other) => ({
            char: other.char,
            meaningFr: other.meaningsFr[0] ?? "",
            meaningEn: other.meaningsEn[0] ?? "",
            meaningJa: other.meaningsJa[0] ?? "",
          }))
      : [],
  };
  return { whole: true, zones: [zone], defaultId: zone.id };
}

function kanjiGroup(root: XmlNode, char: string): XmlNode {
  const stack = [...root.children];
  while (stack.length) {
    const node = stack.shift()!;
    if (node.tag === "g" && attr(node, "element") === char) return node;
    stack.push(...node.children);
  }
  throw new Error(`Groupe KanjiVG introuvable pour ${char}`);
}

export function kanjiSvgCode(char: string): string {
  return char.codePointAt(0)!.toString(16).padStart(5, "0");
}

function drawnRadical(node: XmlNode): boolean {
  const mark = attr(node, "radical");
  return mark === "general" || mark === "tradit";
}

/**
 * KanjiVG sometimes splits one component across several top-level groups
 * (an enclosure, a radical threaded through the character). `kvg:part` marks
 * those pieces. Groups without it stay separate, so two 木 stay two targets.
 */
function zonesFromManyGroups(kanji: Kanji, groups: XmlNode[]): KanjiFigure | null {
  if (groups.length < 3) return null;
  if (groups.some((group) => !attr(group, "element"))) return null;

  type Bucket = { element: string; nodes: XmlNode[]; radicalMark: boolean };
  const buckets: Bucket[] = [];
  const split = new Map<string, Bucket>();
  for (const group of groups) {
    const element = attr(group, "element")!;
    const existing = attr(group, "part") ? split.get(element) : undefined;
    if (existing) {
      existing.nodes.push(group);
      existing.radicalMark = existing.radicalMark || drawnRadical(group);
      continue;
    }
    const bucket: Bucket = { element, nodes: [group], radicalMark: drawnRadical(group) };
    buckets.push(bucket);
    if (attr(group, "part")) split.set(element, bucket);
  }
  if (buckets.length < 2) return null;

  const radical = getRadical(kanji.radicalId);
  const radicalChars = new Set(radical ? [radical.kangxiChar, ...radical.forms.map((form) => form.char)] : []);
  const matches = buckets.filter((bucket) => radicalChars.has(bucket.element));
  if (!matches.length) return null;
  const marked = matches.filter((bucket) => bucket.radicalMark);
  const radicalBuckets = new Set(marked.length ? marked : matches.length === 1 ? matches : []);
  if (!radicalBuckets.size) return null;

  const seen = new Map<string, number>();
  const zones = buckets.map((bucket) => {
    const label = partLabel(bucket.element, kanji.radicalId);
    const count = seen.get(bucket.element) ?? 0;
    seen.set(bucket.element, count + 1);
    const id = count === 0 ? label.ref : `${bucket.element}-${count}`;
    const isRadical = radicalBuckets.has(bucket);
    return {
      id,
      paths: bucket.nodes.flatMap((node) => strokePaths(node)),
      char: bucket.element,
      nameJa: label.nameJa,
      meaningFr: label.meaningFr,
      meaningEn: label.meaningEn,
      meaningJa: label.meaningJa,
      kangxi: isRadical ? label.kangxi : null,
      radical: isRadical,
      containsRadical: false,
      noteFr: null,
      noteEn: null,
      noteJa: null,
      others: [],
    } satisfies KanjiZone;
  });
  if (zones.some((zone) => !zone.paths.length)) return null;
  const chosen = zones.find((zone) => zone.radical) ?? zones[0];
  return { whole: false, zones, defaultId: chosen.id };
}

export function buildFigure(kanji: Kanji, svg: string): KanjiFigure {
  const group = kanjiGroup(parseSvg(svg), kanji.char);
  const top = group.children.filter((child) => child.tag === "g" || child.tag === "path");
  const loose = top.filter((child) => child.tag === "path");
  const groups = top.filter((child) => child.tag === "g");
  const allPaths = strokePaths(group);

  const parts = kanji.structure && !loose.length ? kanji.structure.parts : null;
  if (parts && groups.length === parts.length) {
    const assigned: (string[] | undefined)[] = parts.map(() => undefined);
    let paired = true;
    for (const child of groups) {
      const index = positionIndex(kanji.structure!.layout, attr(child, "position"));
      if (index === null || index >= parts.length || assigned[index]) {
        paired = false;
        break;
      }
      const paths = strokePaths(child);
      if (!paths.length) {
        paired = false;
        break;
      }
      assigned[index] = paths;
    }
    if (paired && assigned.every((paths) => paths?.length)) {
      const zones = parts.map((part, index) => zoneFromPart(kanji, part, assigned[index]!));
      const marked = zones.find((zone) => zone.radical) ?? zones.find((zone) => zone.containsRadical) ?? zones[0];
      return { whole: false, zones, defaultId: marked.id };
    }
  }

  if (!loose.length) {
    const split = zonesFromManyGroups(kanji, groups);
    if (split) return split;
  }
  const figure = wholeFigure(kanji, allPaths);
  const chips = fallbackChips(kanji, groups);
  if (chips.length < 2) return figure;
  const chosen = chips.find((zone) => zone.radical) ?? chips[0];
  return { ...figure, chips, defaultId: chosen.id };
}

/** Parts to offer when the drawing itself cannot be tapped. */
function fallbackChips(kanji: Kanji, groups: XmlNode[]): KanjiZone[] {
  const structure = kanji.structure;
  if (structure && structure.parts.length >= 2 && structure.parts.every((part) => !isLayout(part))) {
    return structure.parts.map((part) => zoneFromPart(kanji, part, []));
  }

  const radical = getRadical(kanji.radicalId);
  const radicalChars = new Set(radical ? [radical.kangxiChar, ...radical.forms.map((form) => form.char)] : []);
  type Bucket = { element: string };
  const buckets: Bucket[] = [];
  const split = new Map<string, Bucket>();
  for (const group of groups) {
    const element = attr(group, "element");
    if (!element || element === kanji.char) continue;
    const existing = attr(group, "part") ? split.get(element) : undefined;
    if (existing) continue;
    const bucket = { element };
    buckets.push(bucket);
    if (attr(group, "part")) split.set(element, bucket);
  }
  if (buckets.length < 2) return [];

  const seen = new Map<string, number>();
  return buckets.map((bucket) => {
    const label = partLabel(bucket.element, kanji.radicalId);
    const count = seen.get(bucket.element) ?? 0;
    seen.set(bucket.element, count + 1);
    const radicalPiece = radicalChars.has(bucket.element);
    return {
      id: count === 0 ? label.ref : `${bucket.element}-${count}`,
      paths: [],
      char: bucket.element,
      nameJa: label.nameJa,
      meaningFr: label.meaningFr,
      meaningEn: label.meaningEn,
      meaningJa: label.meaningJa,
      kangxi: radicalPiece ? label.kangxi : null,
      radical: radicalPiece,
      containsRadical: false,
      noteFr: null,
      noteEn: null,
      noteJa: null,
      others: [],
    } satisfies KanjiZone;
  });
}
