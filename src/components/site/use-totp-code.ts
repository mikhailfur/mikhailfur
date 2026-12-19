"use client";

import { useEffect, useState } from "react";
import { generateTotpCode, type TotpConfig } from "@/lib/totp";

/**
 * Wall-clock time in milliseconds, refreshed four times per second after mount.
 * Returns null during prerender and the first hydration pass so markup matches.
 */
export function useNow(intervalMs = 250): number | null {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, intervalMs);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("focus", update);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("focus", update);
    };
  }, [intervalMs]);

  return now;
}

type TotpCodeState = {
  requestKey: string;
  code: string | null;
  error: string | null;
};

export type TotpCodeResult = {
  code: string | null;
  error: string | null;
  pending: boolean;
};

/**
 * Generates the TOTP code for a config at a time-step counter. The async work
 * is keyed by the counter, so codes refresh exactly when the period rolls over.
 */
export function useTotpCode(
  config: TotpConfig | null,
  counter: number | null,
): TotpCodeResult {
  const requestKey =
    config && counter !== null
      ? `${config.secret}:${config.algorithm}:${config.digits}:${config.period}:${counter}`
      : null;
  const [state, setState] = useState<TotpCodeState | null>(null);

  useEffect(() => {
    if (!config || counter === null || requestKey === null) {
      return;
    }

    let cancelled = false;
    const timestampMs = counter * config.period * 1000;

    generateTotpCode(config, timestampMs)
      .then((code) => {
        if (!cancelled) {
          setState({ requestKey, code, error: null });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            requestKey,
            code: null,
            error: error instanceof Error ? error.message : "Could not generate the code.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [config, counter, requestKey]);

  if (requestKey === null) {
    return { code: null, error: null, pending: false };
  }

  if (state?.requestKey === requestKey) {
    return { code: state.code, error: state.error, pending: false };
  }

  return { code: null, error: null, pending: true };
}
