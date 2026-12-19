import Image from "next/image";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Age } from "./age";
import { RotatingStamp } from "./rotating-stamp";
import { TechTicker } from "./tech-ticker";

const HERO_IMAGE_SIZES = "(min-width: 1024px) 42vw, 100vw";

export function Hero() {
  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative overflow-hidden bg-paper text-ink"
    >
      <div
        aria-hidden="true"
        className="halftone pointer-events-none absolute -left-28 top-28 hidden size-80 rounded-full text-ink/[0.09] lg:block"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-4 pb-10 pt-7 sm:px-6 sm:pb-12 sm:pt-10 lg:px-10 lg:pb-16 lg:pt-14">
        <div className="grid gap-y-9 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-0">
          <div className="lg:col-span-7 lg:row-start-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-paper px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-ink">
                <span className="pulse-dot size-1.5 rounded-full bg-ink" aria-hidden="true" />
                Incheon, South Korea
              </span>
              <span className="inline-flex items-center rounded-full bg-ink px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-paper">
                @mikhail_fur
              </span>
            </div>

            <h1 id="hero-title" className="mt-5 font-display uppercase leading-[0.8] sm:mt-6">
              <span className="block text-[clamp(4.25rem,13.2vw,11.75rem)] leading-[0.8]">
                Mikhail
              </span>
              <span className="mt-1 flex flex-wrap items-end gap-x-5 gap-y-3 sm:mt-2">
                <span className="text-stroke-ink block text-[clamp(4.25rem,13.2vw,11.75rem)] leading-[0.8]">
                  Fur
                </span>
                <span className="mb-1 inline-flex -rotate-3 items-center gap-2 rounded-full border-2 border-ink bg-ink px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.13em] text-paper sm:mb-2.5 sm:text-sm">
                  <span className="pulse-dot size-1.5 rounded-full bg-paper" aria-hidden="true" />
                  <Age /> years old
                </span>
              </span>
            </h1>
          </div>

          <div className="relative lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1 lg:self-center">
            <div className="relative mx-auto w-full max-w-[560px] lg:max-w-none">
              <div
                aria-hidden="true"
                className="halftone absolute inset-0 translate-x-3 translate-y-3 rounded-[1.9rem] text-ink/65 sm:translate-x-4 sm:translate-y-4 sm:rounded-[2.25rem]"
              />

              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] border-2 border-ink bg-paper sm:rounded-[2rem]">
                <Image
                  src="/images/hero-duo.webp"
                  alt="Manga illustration of a fox-eared femboy holding a gamepad and an anime girl with headphones around her neck holding a flip phone, posing side by side in black and white."
                  fill
                  preload
                  sizes={HERO_IMAGE_SIZES}
                  className="object-cover object-[50%_20%]"
                />
                <span className="absolute left-3 top-3 inline-flex -rotate-2 items-center gap-2 rounded-full border-2 border-ink bg-paper px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55)] sm:left-4 sm:top-4">
                  EST. 2007
                </span>
              </div>

              <RotatingStamp
                id="hero-stamp"
                text="DEVELOPER / INCHEON / SOUTH KOREA / WEB + AI / "
                className="absolute -right-4 -top-7 size-24 sm:-right-6 sm:-top-9 sm:size-32 lg:-right-8 lg:size-36"
              />

              <div className="absolute -bottom-5 left-4 flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-full border-2 border-ink bg-paper py-1.5 pl-1.5 pr-5 text-ink shadow-[0_18px_40px_-18px_rgba(0,0,0,0.55)] sm:left-6">
                <Image
                  src="/avatar-still.webp"
                  alt=""
                  width={48}
                  height={48}
                  className="size-11 rounded-full border-2 border-ink object-cover sm:size-12"
                />
                <div className="min-w-0">
                  <p className="font-display text-lg uppercase leading-none">mikhail_fur</p>
                  <p className="mt-1 truncate font-mono text-[9px] uppercase tracking-[0.15em] text-ink/60">
                    Developer / Incheon, KR
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 lg:row-start-2 lg:pt-7">
            <p className="max-w-[56ch] text-[1.05rem] leading-relaxed text-ink/75 sm:text-lg lg:text-xl">
              I&apos;m Mikhail, a <Age className="font-semibold text-ink" />-year-old developer
              in Incheon, South Korea. I build web interfaces, wire local AI into useful tools, and
              self-host the services that hold my projects together.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Button
                asChild
                className="h-12 rounded-full bg-ink px-6 text-sm font-semibold text-paper hover:bg-coal"
              >
                <a href="#stack">
                  Explore the loadout
                  <ArrowDownRight className="size-4" aria-hidden="true" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-12 rounded-full border-2 border-ink bg-paper px-6 text-sm font-semibold text-ink hover:bg-ink hover:text-paper"
              >
                <a href="#links">
                  Find me online
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              </Button>
            </div>

            <p className="mt-5 hidden font-mono text-[10px] uppercase tracking-[0.16em] text-ink/65 sm:block">
              Scroll for the full sheet. The music stays on.
            </p>
          </div>
        </div>
      </div>

      <TechTicker />
    </section>
  );
}
