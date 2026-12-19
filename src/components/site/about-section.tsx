import Image from "next/image";
import { BIRTH_DATE_LABEL } from "@/lib/age";
import { profile } from "@/lib/site-data";
import { Age } from "./age";

const terminalRows = [
  { path: "web/", tools: "Next.js, Nuxt, TypeScript" },
  { path: "ai/", tools: "ComfyUI, Ollama, Python" },
  { path: "infra/", tools: "GoLang, Kubernetes, Dokploy, Docker" },
];

export function AboutSection() {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="section-dark relative overflow-hidden bg-ink text-paper"
    >
      <div
        aria-hidden="true"
        className="halftone pointer-events-none absolute -right-28 top-16 size-[28rem] rounded-full text-paper/10 opacity-70"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-4 py-20 sm:px-6 sm:py-24 lg:px-10 lg:py-32">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2
            id="about-title"
            className="font-display text-[clamp(3.6rem,8.4vw,8.75rem)] uppercase leading-[0.82]"
          >
            <span className="block">Behind the</span>
            <span className="text-stroke-paper block">handle</span>
          </h2>
          <p className="max-w-[35ch] text-base leading-relaxed text-paper/65 sm:text-lg lg:pb-2">
            The short version: I take ideas apart, rebuild them to run on my own hardware, and give
            them an interface worth looking at.
          </p>
        </div>

        <div className="mt-12 grid gap-5 lg:mt-16 lg:grid-cols-12 lg:gap-6">
          <article className="relative overflow-hidden rounded-[2rem] bg-paper p-6 text-ink sm:p-7 lg:col-span-5 xl:col-span-4">
            <div
              aria-hidden="true"
              className="halftone pointer-events-none absolute -right-10 -top-10 size-44 rounded-full text-ink/10"
            />

            <div className="relative flex items-center justify-between gap-4">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink/65">
                Player card
              </span>
              <span className="rounded-full border-2 border-ink px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em]">
                No. 001
              </span>
            </div>

            <div className="relative mt-7 flex flex-col items-center text-center">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-full border-2 border-dashed border-ink/25"
                />
                <Image
                  src="/avatar.webp"
                  alt="Animated manga avatar: a sharp-eyed character with light hair and a black turtleneck."
                  width={240}
                  height={240}
                  unoptimized
                  className="size-40 rounded-full border-[3px] border-ink object-cover sm:size-44"
                />
                <span className="absolute -bottom-1 -right-3 inline-flex -rotate-6 items-center gap-1.5 rounded-full border-2 border-ink bg-ink px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.1em] text-paper">
                  <Age /> y/o
                </span>
              </div>

              <p className="mt-5 font-display text-5xl uppercase leading-none sm:text-[3.4rem]">
                mikhail_fur
              </p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/65">
                Mikhail / developer
              </p>
            </div>

            <dl className="relative mt-7 grid grid-cols-2 gap-x-5 gap-y-4 border-t-2 border-ink pt-5 text-left">
              <div>
                <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink/65">
                  Base
                </dt>
                <dd className="mt-1 text-sm font-semibold leading-snug">
                  {profile.location.city}, {profile.location.country}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink/65">
                  Timezone
                </dt>
                <dd className="mt-1 text-sm font-semibold leading-snug">
                  {profile.location.utcOffset} / {profile.location.timeZone}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink/65">
                  Born
                </dt>
                <dd className="mt-1 text-sm font-semibold leading-snug">{BIRTH_DATE_LABEL}</dd>
              </div>
              <div>
                <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink/65">
                  Age
                </dt>
                <dd className="mt-1 text-sm font-semibold leading-snug">
                  <Age /> years, updating itself
                </dd>
              </div>
            </dl>

            <div className="relative mt-5 flex items-center justify-between gap-3 border-t border-ink/15 pt-4 font-mono text-[9px] uppercase tracking-[0.14em] text-ink/65">
              <span>{profile.location.coordinates}</span>
              <span className="shrink-0">EST. 2007</span>
            </div>
          </article>

          <div className="flex flex-col gap-5 lg:col-span-7 lg:gap-6 xl:col-span-8">
            <div className="rounded-[2rem] border border-white/15 bg-ink-soft p-6 sm:p-8 lg:p-10">
              <p className="max-w-[21ch] text-[clamp(1.8rem,3.3vw,3rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-paper">
                Local models, loud interfaces, and infrastructure that stays boring.
              </p>
              <div className="mt-6 grid gap-4 text-[15px] leading-relaxed text-paper/65 sm:text-base md:grid-cols-2 md:gap-7">
                <p>
                  I&apos;m Mikhail, a developer based in Incheon, South Korea. Most of my work starts
                  with a small question: can this run on my own hardware, can the interface be
                  sharper, and can it still work after a restart?
                </p>
                <p>
                  The answer usually looks like a Next.js or Nuxt front end, a Python or Go service,
                  and a pile of containers. I like tools that stay small, don&apos;t ask for an
                  account, and leave me in control.
                </p>
              </div>
            </div>

            <div className="overflow-hidden rounded-[2rem] border-2 border-white/15 bg-[#0c0c0c]">
              <div className="flex items-center justify-between gap-4 border-b border-white/10 bg-white/[0.03] px-5 py-3">
                <div className="flex items-center gap-2" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-paper/25" />
                  <span className="size-2.5 rounded-full bg-paper/40" />
                  <span className="size-2.5 rounded-full bg-paper/70" />
                </div>
                <p className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
                  mikhail@incheon: ~
                </p>
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
                  zsh
                </span>
              </div>

              <div className="space-y-1 overflow-x-auto p-5 font-mono text-[12px] leading-relaxed text-paper/70 sm:p-6 sm:text-[13px]">
                <p>
                  <span className="text-paper/60">$</span>{" "}
                  <span className="text-paper">whoami</span>
                </p>
                <p className="text-paper">mikhail_fur</p>
                <p className="pt-2">
                  <span className="text-paper/60">$</span>{" "}
                  <span className="text-paper">cat stack.today</span>
                </p>
                <div className="grid grid-cols-[5.2rem_1fr] gap-x-3 gap-y-1 pt-0.5">
                  {terminalRows.map((row) => (
                    <div key={row.path} className="contents">
                      <span className="text-paper/60">{row.path}</span>
                      <span className="text-paper/75">{row.tools}</span>
                    </div>
                  ))}
                </div>
                <p className="flex items-center gap-1.5 pt-2">
                  <span className="text-paper/60">$</span>
                  <span aria-hidden="true" className="caret-blink inline-block h-4 w-2 bg-paper" />
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
