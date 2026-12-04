export type KanjiZone = {
  id: string;
  paths: string[];
  char: string;
  nameJa: string | null;
  meaningFr: string;
  kangxi: number | null;
  radical: boolean;
  containsRadical: boolean;
  note: string | null;
  others: { char: string; meaning: string }[];
};

export type KanjiFigure = {
  /** One zone: the drawing is not split into tappable parts. */
  whole: boolean;
  zones: KanjiZone[];
  defaultId: string;
};
