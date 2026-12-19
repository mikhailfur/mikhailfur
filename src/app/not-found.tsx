import type { Metadata } from "next";
import Link from "next/link";
import { FoxMark } from "@/components/site/fox-mark";

export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-ink px-4 py-16 text-paper">
      <div
        aria-hidden="true"
        className="halftone pointer-events-none absolute -right-24 -top-20 size-[26rem] rounded-full text-paper/15"
      />
      <div
        aria-hidden="true"
        className="speed-lines pointer-events-none absolute -bottom-20 -left-24 h-72 w-[28rem] rotate-12 text-paper/10"
      />

      <div className="relative mx-auto w-full max-w-2xl text-center">
        <FoxMark className="mx-auto size-12" />
        <h1 className="mt-6 font-display text-[clamp(5rem,16vw,10rem)] uppercase leading-[0.8]">
          404
        </h1>
        <p className="text-stroke-paper mt-2 font-display text-[clamp(2.4rem,6vw,4.5rem)] uppercase leading-[0.9]">
          Lost in ink
        </p>
        <p className="mx-auto mt-5 max-w-[42ch] text-base leading-relaxed text-paper/65">
          This page was erased, misfiled or never drawn. The portfolio is still right where you
          left it.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-paper px-6 text-sm font-semibold text-ink transition-colors hover:bg-ash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
        >
          Back to the cover
        </Link>
      </div>
    </main>
  );
}
