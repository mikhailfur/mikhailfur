"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { EntryGate } from "./entry-gate";
import { MusicPlayer } from "./music-player";
import { MusicProvider } from "./music-provider";

function Experience({ children }: { children: ReactNode }) {
  const [entered, setEntered] = useState(false);
  const siteRef = useRef<HTMLDivElement>(null);
  const hasEnteredRef = useRef(false);

  // Lock the page behind the entry gate, then release it once the gate leaves.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    if (!entered) {
      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
      window.scrollTo(0, 0);
    } else {
      html.style.overflow = "";
      body.style.overflow = "";
    }

    return () => {
      html.style.overflow = "";
      body.style.overflow = "";
    };
  }, [entered]);

  const handleEntered = useCallback(() => {
    hasEnteredRef.current = true;
    setEntered(true);
  }, []);

  useEffect(() => {
    if (entered && hasEnteredRef.current) {
      siteRef.current?.focus({ preventScroll: true });
    }
  }, [entered]);

  return (
    <>
      {!entered ? <EntryGate onFinished={handleEntered} /> : null}

      <div
        ref={siteRef}
        id="site"
        tabIndex={-1}
        inert={!entered}
        aria-hidden={!entered || undefined}
        className="outline-none"
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:border-2 focus:border-paper focus:bg-ink focus:px-5 focus:py-2.5 focus:font-mono focus:text-xs focus:uppercase focus:tracking-[0.16em] focus:text-paper"
        >
          Skip to content
        </a>

        {children}
        <MusicPlayer />
      </div>
    </>
  );
}

/**
 * Client shell around the server-rendered page: owns the entry gate, global
 * music state, the persistent player, tooltips and toasts.
 */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <MusicProvider>
      <TooltipProvider delayDuration={200}>
        <Experience>{children}</Experience>
        <Toaster />
      </TooltipProvider>
    </MusicProvider>
  );
}
