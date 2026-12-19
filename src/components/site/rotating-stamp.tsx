import { Asterisk } from "lucide-react";
import { cn } from "@/lib/utils";

type RotatingStampProps = {
  /** Unique id for the circular SVG path. */
  id: string;
  text: string;
  className?: string;
  tone?: "paper" | "ink";
};

/** Circular manga-style seal with rotating type. Purely decorative. */
export function RotatingStamp({ id, text, className, tone = "paper" }: RotatingStampProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative grid size-28 shrink-0 place-items-center rounded-full border-2 shadow-[0_14px_30px_-16px_rgba(0,0,0,0.65)]",
        tone === "paper"
          ? "border-ink bg-paper text-ink"
          : "border-paper bg-ink text-paper",
        className,
      )}
    >
      <svg viewBox="0 0 128 128" className="spin-slow size-full origin-center">
        <defs>
          <path
            id={id}
            d="M 64,64 m -45,0 a 45,45 0 1,1 90,0 a 45,45 0 1,1 -90,0"
            fill="none"
          />
        </defs>
        <text className="fill-current font-mono text-[9.2px] font-semibold uppercase">
          <textPath href={`#${id}`} startOffset="0">
            {text}
          </textPath>
        </text>
      </svg>
      <Asterisk className="absolute size-8" strokeWidth={2.4} />
    </div>
  );
}
