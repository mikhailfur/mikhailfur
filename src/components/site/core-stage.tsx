"use client";

import { useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { MousePointer2, Pause, Play } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CORE_MODES, type CoreMode } from "./core-types";

const KitsuneCoreCanvas = dynamic(() => import("./kitsune-core-canvas"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 z-10 grid place-items-center">
      <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-paper/60">
        Waking the core...
      </p>
    </div>
  ),
});

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function CoreStage() {
  const [mode, setMode] = useState<CoreMode>("chrome");
  const [failed, setFailed] = useState(false);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  // Until the visitor touches the control, spin is on unless they prefer reduced motion.
  const [spinChoice, setSpinChoice] = useState<boolean | null>(null);
  const spinning = spinChoice ?? !prefersReducedMotion;

  return (
    <div
      data-testid="core-stage"
      className="relative isolate h-[540px] overflow-hidden rounded-[2rem] border-2 border-white/15 bg-[#0b0b0b] sm:h-[600px] lg:h-[650px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(255,255,255,0.16),rgba(255,255,255,0.04)_34%,transparent_64%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06] sm:size-[34rem]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[38rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.035] sm:size-[50rem]"
      />
      <div
        aria-hidden="true"
        className="halftone-fine pointer-events-none absolute -bottom-12 -left-12 size-52 rounded-full text-white/[0.08]"
      />

      {failed ? (
        <div className="absolute inset-0 z-20 grid place-items-center px-6 text-center">
          <div className="max-w-sm">
            <div className="mx-auto grid size-28 place-items-center rounded-full border-2 border-dashed border-white/25 font-display text-4xl text-paper/70">
              3D
            </div>
            <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-paper/75">
              WebGL is unavailable
            </p>
            <p className="mt-2 text-sm leading-relaxed text-paper/65">
              The core needs WebGL, which this browser did not provide. The rest of the page still
              works.
            </p>
          </div>
        </div>
      ) : (
        <>
          <KitsuneCoreCanvas
            mode={mode}
            spinning={spinning}
            onFail={() => setFailed(true)}
            onToggleSpin={() => setSpinChoice(!spinning)}
          />

          <div className="pointer-events-none absolute inset-x-4 top-4 z-20 flex items-start justify-between gap-3 sm:inset-x-6 sm:top-6">
            <span className="hidden items-center gap-2 rounded-full border border-white/15 bg-ink px-3.5 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/65 sm:inline-flex">
              <span className="pulse-dot size-1.5 rounded-full bg-paper" aria-hidden="true" />
              Three.js viewport
            </span>

            <div className="pointer-events-auto ml-auto flex items-center gap-2">
              <div
                role="group"
                aria-label="Render mode"
                className="flex items-center gap-0.5 rounded-full border border-white/15 bg-ink p-1"
              >
                {CORE_MODES.map((item) => {
                  const isActive = mode === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setMode(item.value)}
                      className={cn(
                        "h-9 rounded-full px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.13em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper sm:px-4",
                        isActive
                          ? "bg-paper text-ink"
                          : "text-paper/60 hover:bg-white/10 hover:text-paper",
                      )}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => setSpinChoice(!spinning)}
                    aria-label={spinning ? "Pause automatic spin" : "Resume automatic spin"}
                    aria-pressed={!spinning}
                    className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15 bg-ink text-paper transition-colors hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
                  >
                    {spinning ? (
                      <Pause className="size-4 fill-current" strokeWidth={0} aria-hidden="true" />
                    ) : (
                      <Play className="ml-0.5 size-4 fill-current" strokeWidth={0} aria-hidden="true" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  sideOffset={10}
                  className="border border-white/20 bg-ink font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-paper"
                >
                  {spinning ? "Pause spin" : "Resume spin"}
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 sm:inset-x-6 sm:bottom-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-ink px-3.5 py-2 text-[11px] font-medium text-paper/70">
              <MousePointer2 className="size-3.5 shrink-0" aria-hidden="true" />
              Drag to rotate. Arrow keys work too.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
