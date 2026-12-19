import { stack } from "@/lib/site-data";
import { StackExplorer } from "./stack-explorer";

export function StackSection() {
  return (
    <section
      id="stack"
      aria-labelledby="stack-title"
      className="relative overflow-hidden bg-paper text-ink"
    >
      <div
        aria-hidden="true"
        className="speed-lines pointer-events-none absolute -right-16 top-12 hidden h-72 w-72 rotate-12 text-ink/[0.06] lg:block"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-4 py-20 sm:px-6 sm:py-24 lg:px-10 lg:py-32">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2
            id="stack-title"
            className="font-display text-[clamp(3.6rem,8.4vw,8.75rem)] uppercase leading-[0.82]"
          >
            <span className="block">The</span>
            <span className="text-stroke-ink block">loadout</span>
          </h2>
          <p className="max-w-[36ch] text-base leading-relaxed text-ink/65 sm:text-lg lg:pb-2">
            Ten tools I actually reach for, sorted by where they show up: the front end, the AI lab,
            or the infrastructure underneath.
          </p>
        </div>

        <StackExplorer items={stack} />
      </div>
    </section>
  );
}
