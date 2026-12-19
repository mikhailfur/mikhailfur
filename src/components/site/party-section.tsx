import { characters } from "@/lib/site-data";
import { CharacterGallery } from "./character-gallery";

export function PartySection() {
  return (
    <section
      id="party"
      aria-labelledby="party-title"
      className="relative overflow-hidden bg-paper text-ink"
    >
      <div
        aria-hidden="true"
        className="halftone pointer-events-none absolute -left-24 top-24 hidden size-72 rounded-full text-ink/[0.07] lg:block"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-4 py-20 sm:px-6 sm:py-24 lg:px-10 lg:py-32">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2
            id="party-title"
            className="font-display text-[clamp(3.6rem,8.4vw,8.75rem)] uppercase leading-[0.82]"
          >
            <span className="block">Character</span>
            <span className="text-stroke-ink block">Select</span>
          </h2>
          <p className="max-w-[38ch] text-base leading-relaxed text-ink/65 sm:text-lg lg:pb-2">
            Meet the ink crew guarding this site: two femboys, two anime girls, one shared lack of
            color. Pick a card to open the full sheet.
          </p>
        </div>

        <div className="mt-10 sm:mt-14">
          <CharacterGallery characters={characters} />
        </div>
      </div>
    </section>
  );
}
