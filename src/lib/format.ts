export function formatKun(reading: string) {
  return reading.replace(".", "・");
}

export function traitLabel(strokes: number) {
  return strokes <= 1 ? "1 trait" : `${strokes} traits`;
}

export function readingLine(on: string[], kun: string[]) {
  const parts = [on[0], kun[0] ? formatKun(kun[0]) : null].filter(Boolean);
  return parts.join(" · ");
}
