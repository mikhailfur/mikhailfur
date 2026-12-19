import { CoreStage } from "./core-stage";

export function CoreSection() {
  return (
    <section
      id="core"
      aria-labelledby="core-title"
      className="section-dark relative overflow-hidden bg-ink text-paper"
    >
      <div className="relative mx-auto w-full max-w-[1440px] px-4 py-20 sm:px-6 sm:py-24 lg:px-10 lg:py-32">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2
            id="core-title"
            className="font-display text-[clamp(3.6rem,8.4vw,8.75rem)] uppercase leading-[0.82]"
          >
            <span className="block">Kitsune</span>
            <span className="text-stroke-paper block">Core</span>
          </h2>
          <p className="max-w-[36ch] text-base leading-relaxed text-paper/65 sm:text-lg lg:pb-2">
            A Three.js toy with no practical purpose. Drag it, switch the render mode, and pretend
            that counts as a break.
          </p>
        </div>

        <div className="mt-10 sm:mt-12">
          <CoreStage />
        </div>
      </div>
    </section>
  );
}
