import Link from "next/link";
import { ArrowUp, KeyRound } from "lucide-react";
import { FoxMark } from "./fox-mark";

export function SiteFooter() {
  return (
    <footer className="section-dark relative overflow-hidden border-t border-white/10 bg-ink pb-28 text-paper sm:pb-32">
      <div className="mx-auto w-full max-w-[1440px] px-4 pt-12 sm:px-6 sm:pt-16 lg:px-10">
        <div className="flex flex-col gap-8 border-b border-white/10 pb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-paper text-ink">
                <FoxMark className="size-7" />
              </span>
              <div>
                <p className="font-display text-2xl uppercase leading-none">mikhail_fur</p>
                <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.15em] text-paper/60">
                  Incheon, South Korea / UTC+9
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-[28ch] text-xl font-semibold leading-tight tracking-[-0.015em] sm:text-2xl">
              Pick a channel above. I&apos;ll see it.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/2fa"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 px-5 text-sm font-medium text-paper/80 transition-colors hover:border-paper hover:bg-paper hover:text-ink"
            >
              <KeyRound className="size-4" aria-hidden="true" />
              2FA vault
            </Link>
            <a
              href="#links"
              className="inline-flex h-11 items-center rounded-full border border-white/20 px-5 text-sm font-medium text-paper/80 transition-colors hover:border-paper hover:bg-paper hover:text-ink"
            >
              All links
            </a>
            <a
              href="#top"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-paper px-5 text-sm font-semibold text-ink transition-colors hover:bg-ash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
            >
              Back to top
              <ArrowUp className="size-4" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 py-6 font-mono text-[10px] uppercase tracking-[0.13em] text-paper/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 mikhail_fur. All rights reserved, all color declined.</p>
          <p>Mascots: GPT Image 2.6 Sunburst &amp; Flare. Built with Next.js + Three.js.</p>
        </div>
      </div>

      <p
        aria-hidden="true"
        className="pointer-events-none select-none whitespace-nowrap px-2 pb-2 text-center font-display text-[clamp(3.2rem,14.5vw,14rem)] uppercase leading-[0.86] text-paper"
      >
        mikhail_fur
      </p>
    </footer>
  );
}
