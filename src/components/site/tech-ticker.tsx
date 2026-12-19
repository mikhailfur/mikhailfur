import { Asterisk } from "lucide-react";
import { stack } from "@/lib/site-data";
import { cn } from "@/lib/utils";

/** Scrolling black ink strip listing every tool in the stack. */
export function TechTicker() {
  const names = stack.map((item) => item.name);
  const copy = [0, 1];

  return (
    <div className="marquee relative overflow-hidden border-y-2 border-ink bg-ink py-4 text-paper sm:py-5">
      <p className="sr-only">Technologies I work with: {names.join(", ")}.</p>
      <div aria-hidden="true" className="marquee-track flex w-max shrink-0 items-center">
        {copy.map((copyIndex) => (
          <div key={copyIndex} className="flex shrink-0 items-center">
            {names.map((name, itemIndex) => (
              <span key={`${copyIndex}-${name}`} className="flex shrink-0 items-center">
                <span
                  className={cn(
                    "px-5 font-display text-[1.9rem] uppercase leading-none sm:px-8 sm:text-[2.35rem]",
                    itemIndex % 3 === 1 && "text-stroke-paper",
                  )}
                >
                  {name}
                </span>
                <Asterisk className="size-5 shrink-0 text-paper/65" strokeWidth={2.2} />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
