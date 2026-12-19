"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyHandleButton({ handle }: { handle: string }) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API is unavailable");
      }

      await navigator.clipboard.writeText(handle);
      setCopied(true);
      toast.success("Handle copied", {
        description: `${handle} is on your clipboard.`,
      });

      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error("Could not copy the handle", {
        description: `Copy it manually: ${handle}`,
      });
    }
  };

  return (
    <Button
      type="button"
      onClick={() => void handleCopy()}
      data-testid="copy-handle"
      className="h-12 w-full rounded-full bg-paper px-5 text-sm font-semibold text-ink hover:bg-ash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
    >
      {copied ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <Copy className="size-4" aria-hidden="true" />
      )}
      {copied ? "Copied to clipboard" : "Copy handle"}
    </Button>
  );
}
