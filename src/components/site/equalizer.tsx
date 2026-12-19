import { cn } from "@/lib/utils";

type EqualizerProps = {
  playing?: boolean;
  className?: string;
};

/** Tiny four-bar equalizer. The bars animate only while `playing` is true. */
export function Equalizer({ playing = true, className }: EqualizerProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-3.5 w-5 shrink-0 items-end gap-[2px]",
        !playing && "eq-paused",
        className,
      )}
    >
      {[0, 1, 2, 3].map((bar) => (
        <span key={bar} className="eq-bar block h-full w-[3px] flex-1 rounded-full bg-current" />
      ))}
    </span>
  );
}
