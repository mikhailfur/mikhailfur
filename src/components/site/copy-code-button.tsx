"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { formatTotpCode } from "@/lib/totp";
import { cn } from "@/lib/utils";

type CopyCodeButtonProps = {
  code: string | null;
  label: string;
  testId: string;
  className?: string;
};

/** Copies the raw TOTP digits (without display spacing) and confirms with a toast. */
export function CopyCodeButton({ code, label, testId, className }: CopyCodeButtonProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const copied = code !== null && copiedCode === code;

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!code) {
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API is unavailable");
      }

      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success("Code copied", {
        description: `${label} is on your clipboard.`,
      });

      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => setCopiedCode(null), 2200);
    } catch {
      toast.error("Could not copy the code", {
        description: `Copy it manually: ${formatTotpCode(code)}`,
      });
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      disabled={!code}
      data-testid={testId}
      aria-label={copied ? `Code copied for ${label}` : `Copy code for ${label}`}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full text-sm font-semibold transition-[background-color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-35",
        className,
      )}
    >
      {copied ? (
        <Check className="size-4" aria-hidden="true" />
      ) : (
        <Copy className="size-4" aria-hidden="true" />
      )}
      {copied ? "Copied" : "Copy code"}
    </button>
  );
}
