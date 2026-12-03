import { isLayout, resolvePart } from "@/lib/db";
import type { PartNode } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Decomposition({ node }: { node: PartNode }) {
  if (!isLayout(node)) return <Tile node={node} />;
  if (node.layout === "lb") {
    const [inner, wrap] = node.parts;
    const radical = wrap ? resolvePart(wrap) : null;
    return (
      <div className="relative min-h-36 rounded-3xl border border-seal/40 bg-seal-soft/60 px-4 pb-14 pt-4">
        <div className="pointer-events-none absolute inset-y-4 left-3 w-px bg-seal/50" />
        <div className="pointer-events-none absolute bottom-3 left-3 right-4 h-px bg-seal/50" />
        <div className="pl-8">
          {inner ? <Decomposition node={inner} /> : null}
        </div>
        {radical ? (
          <div className="absolute bottom-3 left-3 flex items-end gap-2 text-seal">
            <span className="font-kanji text-4xl leading-none">{radical.char}</span>
            <span className="pb-0.5 text-[11px] font-semibold tracking-wide">
              部首 · {radical.title}
            </span>
          </div>
        ) : null}
      </div>
    );
  }

  const vertical = node.layout === "tb";
  return (
    <div className={cn("flex gap-2", vertical ? "flex-col" : "flex-row")}>
      {node.parts.map((part, index) => (
        <div key={index} className="min-w-0 flex-1">
          <Decomposition node={part} />
        </div>
      ))}
    </div>
  );
}

function Tile({ node }: { node: PartNode }) {
  const part = resolvePart(node);
  const marked = part.radical || part.containsRadical;
  return (
    <div
      className={cn(
        "flex min-h-28 flex-col items-center justify-center rounded-3xl border px-3 py-4 text-center",
        marked
          ? "border-seal bg-seal-soft"
          : "border-line bg-card",
        part.containsRadical && "border-dashed",
      )}
    >
      <span
        className={cn(
          "mb-1 text-[10px] font-semibold tracking-[0.14em]",
          marked ? "text-seal" : "invisible",
        )}
      >
        {part.containsRadical ? "RADICAL DEDANS" : "部首"}
      </span>
      <span className="font-kanji text-5xl leading-none text-ink">{part.char}</span>
      <span className={cn("mt-2 text-sm", marked ? "font-medium text-seal" : "text-muted")}>
        {part.title}
      </span>
      {part.subtitle ? <span className="text-xs text-muted">{part.subtitle}</span> : null}
    </div>
  );
}
