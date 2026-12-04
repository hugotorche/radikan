export type KanjiZone = {
  id: string;
  paths: string[];
  char: string;
  nameJa: string | null;
  meaningFr: string;
  meaningEn: string;
  meaningJa: string;
  kangxi: number | null;
  radical: boolean;
  containsRadical: boolean;
  noteFr: string | null;
  noteEn: string | null;
  noteJa: string | null;
  others: { char: string; meaningFr: string; meaningEn: string; meaningJa: string }[];
};

export type KanjiFigure = {
  /** One zone: the drawing is not split into tappable parts. */
  whole: boolean;
  zones: KanjiZone[];
  defaultId: string;
};
