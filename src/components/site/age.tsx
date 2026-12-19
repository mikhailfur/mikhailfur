"use client";

import { useSyncExternalStore } from "react";
import { getMikhailAge } from "@/lib/age";

/**
 * Static snapshot used while prerendering. The real age is derived from the
 * birth date on the client, so it rolls over on the birthday without a rebuild.
 */
const PRERENDER_AGE = 19;

function subscribeToClock(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(timer);
}

function getClientAge() {
  return getMikhailAge();
}

function getServerAge() {
  return PRERENDER_AGE;
}

type AgeProps = {
  className?: string;
};

export function Age({ className }: AgeProps) {
  const age = useSyncExternalStore(subscribeToClock, getClientAge, getServerAge);

  return (
    <span className={className} data-testid="age">
      {age}
    </span>
  );
}
