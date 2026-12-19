"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { soundtrack } from "@/lib/site-data";
import { Age } from "./age";
import { Equalizer } from "./equalizer";
import { FoxMark } from "./fox-mark";
import { useMusic } from "./music-provider";
import { RotatingStamp } from "./rotating-stamp";

const GATE_IMAGE_SIZES = "(min-width: 1024px) 40vw, 100vw";

type EntryGateProps = {
  onFinished: () => void;
};

/**
 * Full-screen "click to enter" cover. The click is the only thing that starts
 * the soundtrack, which keeps browsers' autoplay rules happy.
 */
export function EntryGate({ onFinished }: EntryGateProps) {
  const { play } = useMusic();
  const overlayRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    buttonRef.current?.focus({ preventScroll: true });
    // Warm up the animation module so the exit starts on the same frame as the click.
    void import("animejs");
  }, []);

  const handleEnter = useCallback(() => {
    if (leaving) {
      return;
    }

    setLeaving(true);
    void play();

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      onFinished();
      return;
    }

    let finished = false;
    const finish = () => {
      if (!finished) {
        finished = true;
        onFinished();
      }
    };
    // Safety net in case the animation module cannot load.
    const safetyTimer = window.setTimeout(finish, 1600);

    import("animejs")
      .then(({ animate }) => {
        const overlay = overlayRef.current;
        if (!overlay) {
          window.clearTimeout(safetyTimer);
          finish();
          return;
        }

        animate(overlay, {
          y: "-100%",
          duration: 900,
          ease: "inOutQuart",
          onComplete: () => {
            window.clearTimeout(safetyTimer);
            finish();
          },
        });
      })
      .catch(() => {
        window.clearTimeout(safetyTimer);
        finish();
      });
  }, [leaving, onFinished, play]);

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-title"
      aria-describedby="entry-desc"
      data-testid="entry-gate"
      className="fixed inset-0 z-[100] overflow-x-hidden overflow-y-auto overscroll-contain bg-ink text-paper will-change-transform"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="halftone absolute -right-28 -top-24 size-[30rem] rounded-full text-paper/20 opacity-70 sm:size-[38rem]" />
        <div className="speed-lines absolute -bottom-24 -left-24 h-80 w-[32rem] rotate-12 text-paper/10 opacity-70" />
        <div className="absolute left-1/2 top-0 h-full w-px bg-paper/5" />
      </div>

      <div className="relative mx-auto flex min-h-dvh w-full max-w-[1600px] flex-col px-4 pb-5 pt-4 sm:px-6 sm:pb-6 sm:pt-6 lg:px-8 lg:pb-7 lg:pt-6">
        <header className="relative z-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FoxMark className="size-7" />
            <span className="font-display text-[1.4rem] uppercase leading-none tracking-[0.02em]">
              mikhail_fur
            </span>
          </div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-paper/60">
            Portfolio / Vol. 01
          </p>
        </header>

        <div className="relative z-10 grid flex-1 items-center gap-6 py-5 sm:gap-8 lg:grid-cols-12 lg:gap-10 lg:py-5">
          <div className="order-2 flex flex-col items-start lg:order-1 lg:col-span-7">
            <h1
              id="entry-title"
              className="font-display text-[clamp(4.5rem,12vw,12rem)] uppercase leading-[0.8]"
            >
              <span className="block">Mikhail</span>
              <span className="text-stroke-paper block">Fur</span>
            </h1>

            <p
              id="entry-desc"
              className="mt-5 max-w-[36rem] text-base leading-relaxed text-paper/70 sm:mt-6 sm:text-lg lg:text-xl"
            >
              A developer from Incheon, South Korea. This portfolio is black, white and loud.
            </p>

            <button
              ref={buttonRef}
              type="button"
              onClick={handleEnter}
              aria-disabled={leaving}
              data-testid="enter-button"
              className="group relative mt-6 flex w-full max-w-[430px] items-center justify-between gap-4 rounded-full border-2 border-paper bg-paper py-2 pl-6 pr-2 text-ink transition-[background-color,color,transform] duration-200 hover:-translate-y-0.5 hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper sm:mt-8 sm:pl-8 sm:pr-2.5"
            >
              <span className="font-display text-[clamp(1.75rem,3.2vw,2.6rem)] uppercase leading-none tracking-[0.03em]">
                Click to enter
              </span>
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-paper transition-colors group-hover:bg-paper group-hover:text-ink sm:size-14">
                <Play
                  className="ml-0.5 size-5 fill-current sm:size-6"
                  strokeWidth={0}
                  aria-hidden="true"
                />
              </span>
            </button>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-paper/60 sm:mt-5">
              <Equalizer playing className="text-paper" />
              <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
                Sound on: {soundtrack.title}
              </span>
              <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-paper/60 sm:inline">
                / starts on entry
              </span>
            </div>
          </div>

          <div className="order-1 w-full lg:order-2 lg:col-span-5 lg:max-w-[560px] lg:justify-self-end">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -inset-2 rotate-2 rounded-[2rem] border border-paper/15 sm:rounded-[2.5rem] lg:-inset-3"
              />
              <div className="relative aspect-[4/5] max-h-[29dvh] min-h-[165px] w-full overflow-hidden rounded-[1.75rem] border-2 border-paper/25 bg-paper text-ink sm:max-h-[32dvh] sm:rounded-[2rem] lg:max-h-[calc(100dvh-6.5rem)] lg:min-h-0">
                <Image
                  src="/images/hero-duo.webp"
                  alt="Manga illustration of a fox-eared femboy holding a gamepad and an anime girl holding a flip phone, posing side by side in black and white."
                  fill
                  preload
                  sizes={GATE_IMAGE_SIZES}
                  className="object-cover object-top lg:object-center"
                />
                <span className="absolute left-3 top-3 inline-flex -rotate-2 items-center gap-2 rounded-full border-2 border-ink bg-paper px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink shadow-[0_10px_24px_-12px_rgba(0,0,0,0.6)] sm:left-4 sm:top-4">
                  <span className="size-1.5 rounded-full bg-ink pulse-dot" aria-hidden="true" />
                  <Age /> y/o
                </span>
                <span className="absolute bottom-3 right-3 rotate-[-2deg] rounded-full border-2 border-ink bg-ink px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-paper sm:bottom-4 sm:right-4">
                  Incheon, KR
                </span>
              </div>

              <RotatingStamp
                id="gate-stamp"
                text="INK / CODE / INCHEON / SOUTH KOREA / "
                className="absolute -bottom-8 -left-6 hidden lg:grid lg:size-32"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
