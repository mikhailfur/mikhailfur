"use client";

import { useEffect, useState } from "react";
import { getIncheonTimeLabel } from "@/lib/time";

/** Live clock for Incheon, refreshed every 30 seconds on the client. */
export function LocalTime() {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setLabel(getIncheonTimeLabel());
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span data-testid="incheon-time" suppressHydrationWarning>
      {label ?? "--:--"}
    </span>
  );
}
