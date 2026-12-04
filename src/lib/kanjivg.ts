import fs from "node:fs";
import path from "node:path";
import { allKanji, getRadical, isLayout, resolvePart } from "@/lib/db";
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

export function buildFigure(kanji: Kanji): KanjiFigure {
  const file = path.join(process.cwd(), "src/data/kanjivg", `${kanji.char.codePointAt(0)!.toString(16).padStart(5, "0")}.svg`);
  const svg = fs.readFileSync(file, "utf8");
  const group = kanjiGroup(parseSvg(svg), kanji.char);
  const top = group.children.filter((child) => child.tag === "g" || child.tag === "path");
  const loose = top.filter((child) => child.tag === "path");
  const groups = top.filter((child) => child.tag === "g");
  const allPaths = strokePaths(group);

  const parts = kanji.structure && !loose.length ? kanji.structure.parts : null;
  if (!parts || groups.length !== parts.length) return wholeFigure(kanji, allPaths);

  const assigned: (string[] | undefined)[] = parts.map(() => undefined);
  for (const child of groups) {
    const index = positionIndex(kanji.structure!.layout, attr(child, "position"));
    if (index === null || index >= parts.length || assigned[index]) return wholeFigure(kanji, allPaths);
    const paths = strokePaths(child);
    if (!paths.length) return wholeFigure(kanji, allPaths);
    assigned[index] = paths;
  }
  if (assigned.some((paths) => !paths?.length)) return wholeFigure(kanji, allPaths);

  const zones = parts.map((part, index) => zoneFromPart(kanji, part, assigned[index]!));
  const marked = zones.find((zone) => zone.radical) ?? zones.find((zone) => zone.containsRadical) ?? zones[0];
  return { whole: false, zones, defaultId: marked.id };
}
