import { clock, frameAt, type SeekFrames } from "@/components/craft/seek-preview";
import { Label } from "@/components/ds";
import { cn } from "@/lib/utils";

export interface Preview {
  /** The moment pointed at, or null when the pointer is elsewhere. */
  time: number | null;
  /** The sheets the timeline has loaded so far. */
  sheets: readonly string[];
}

/** One sheet: hatched until it has been fetched, with the frame in use marked. */
function Sheet({ level, index, preview }: { level: SeekFrames; index: number; preview: Preview }) {
  const src = typeof level.src === "string" ? level.src : level.src[index];
  const loaded = preview.sheets.includes(src);
  const at = preview.time === null ? null : frameAt(level, preview.time);
  return (
    <div
      className="relative w-full bg-hatch"
      style={{ aspectRatio: `${level.width * level.columns} / ${level.height * level.rows}` }}
    >
      {loaded ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="absolute inset-0 size-full" />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center">
          <Label>{index + 1}</Label>
        </span>
      )}
      {at?.sheet === index && (
        <span
          className="absolute z-10 border border-background outline outline-2 outline-foreground"
          style={{
            left: `${(at.column / level.columns) * 100}%`,
            top: `${(at.row / level.rows) * 100}%`,
            width: `${100 / level.columns}%`,
            height: `${100 / level.rows}%`,
          }}
        />
      )}
    </div>
  );
}

/**
 * What a seek preview is made of, live: the sheets behind the player, each appearing as the player
 * fetches it, and the frame the pointer has picked out of them.
 */
export function StoryboardPanel({
  levels,
  preview,
  className,
}: {
  /** The small level, then the large one. */
  levels: readonly SeekFrames[];
  preview: Preview;
  className?: string;
}) {
  const [small, large] = levels;
  const at = preview.time === null ? null : frameAt(large, preview.time);
  const total = 1 + large.src.length;
  const facts = [
    ["Time", at ? clock(preview.time!) : "-"],
    ["Sheet", at ? at.sheet + 1 : "-"],
    ["Row", at ? at.row + 1 : "-"],
    ["Column", at ? at.column + 1 : "-"],
    ["Fetched", `${preview.sheets.length} of ${total}`],
  ] as const;

  return (
    <div className={className}>
      <div aria-hidden="true" className="grid gap-4 p-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label>
            Small // {small.width}x{small.height}, every {small.interval}s
          </Label>
          <Sheet level={small} index={0} preview={preview} />
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label>
            Large // {large.width}x{large.height}, every {large.interval}s
          </Label>
          <div className="grid grid-cols-3 gap-2">
            {Array.from(large.src, (src, index) => (
              <Sheet key={src} level={large} index={index} preview={preview} />
            ))}
          </div>
        </div>
      </div>
      <dl className={cn("grid grid-cols-3 border-t border-line sm:grid-cols-5")}>
        {facts.map(([name, value]) => (
          <div key={name} className="px-4 py-3">
            <Label as="dt">{name}</Label>
            <dd className="font-mono text-sm tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
