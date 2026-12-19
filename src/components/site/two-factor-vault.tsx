"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import { CopyCodeButton } from "@/components/site/copy-code-button";
import { FoxMark } from "@/components/site/fox-mark";
import { useNow, useTotpCode } from "@/components/site/use-totp-code";
import { Toaster } from "@/components/ui/sonner";
import {
  formatTotpCode,
  getTotpTiming,
  parseTotpInput,
  TotpInputError,
  type ParsedTotpInput,
} from "@/lib/totp";
import {
  MAX_TOTP_VAULT_ENTRIES,
  MAX_TOTP_VAULT_LABEL_LENGTH,
  createVaultEntry,
  hasTotpConfig,
  loadVault,
  saveVault,
  toTotpConfig,
  type TotpVaultEntry,
} from "@/lib/totp-vault";
import { cn } from "@/lib/utils";

const DEMO_SECRET = "JBSWY3DPEHPK3PXP";

type ParseResult = {
  parsed: ParsedTotpInput | null;
  error: string | null;
};

/** Client-only TOTP generator and localStorage vault mounted at /2fa. */
export function TwoFactorVault() {
  const [entries, setEntries] = useState<TotpVaultEntry[]>([]);
  const [vaultReady, setVaultReady] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [labelInput, setLabelInput] = useState("");
  const [keyVisible, setKeyVisible] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const now = useNow(250);

  useEffect(() => {
    const syncVault = () => {
      setEntries(loadVault());
      setVaultReady(true);
    };
    syncVault();
  }, []);

  const parseResult = useMemo<ParseResult>(() => {
    if (!keyInput.trim()) {
      return { parsed: null, error: null };
    }
    try {
      return { parsed: parseTotpInput(keyInput), error: null };
    } catch (error) {
      return {
        parsed: null,
        error: error instanceof TotpInputError ? error.message : "Could not read that key.",
      };
    }
  }, [keyInput]);
  const { parsed, error: inputError } = parseResult;

  const previewConfig = parsed?.config ?? null;
  const previewTiming =
    previewConfig && now !== null ? getTotpTiming(previewConfig.period, now) : null;
  const previewTotp = useTotpCode(previewConfig, previewTiming?.counter ?? null);

  const previewLabel = labelInput.trim() || parsed?.label || parsed?.issuer || "Live preview";
  const previewIssuer =
    parsed?.issuer && parsed.issuer.toLowerCase() !== previewLabel.toLowerCase()
      ? parsed.issuer
      : "";
  const previewHasCode = parsed !== null && previewTotp.code !== null;
  const previewProgress = previewHasCode && previewTiming ? previewTiming.progress : 0;
  const previewTimerLabel = previewHasCode && previewTiming
    ? `${previewTiming.remainingSeconds}s left`
    : parsed
      ? previewTotp.error
        ? "Unavailable"
        : "Syncing"
      : "Waiting";
  const previewFooterLeft = parsed
    ? `Refreshes every ${parsed.config.period}s`
    : inputError
      ? "Key not recognized"
      : "No key loaded";

  let previewMessage: string | null = null;
  if (previewTotp.error) {
    previewMessage = previewTotp.error;
  } else if (parsed && previewTotp.pending) {
    previewMessage = "Generating the next code...";
  } else if (!parsed && inputError) {
    previewMessage = "Fix the key on the left to generate a code.";
  } else if (!parsed) {
    previewMessage = "Paste a key to see the live code. Keys stay in this browser.";
  }

  const resetForm = () => {
    setKeyInput("");
    setLabelInput("");
    setKeyVisible(false);
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!parsed) {
      return;
    }

    if (entries.length >= MAX_TOTP_VAULT_ENTRIES) {
      toast.error("Vault is full", {
        description: `This browser vault holds up to ${MAX_TOTP_VAULT_ENTRIES} keys. Remove one before adding another.`,
      });
      return;
    }

    if (hasTotpConfig(entries, parsed.config)) {
      toast.info("That key is already in your vault", {
        description: "Change the Base32 key if you meant to add a different account.",
      });
      return;
    }

    let entry: TotpVaultEntry;
    try {
      entry = createVaultEntry(parsed, { label: labelInput });
    } catch {
      toast.error("Could not save that key", {
        description: "Double-check the key and try again.",
      });
      return;
    }

    const nextEntries = [entry, ...entries];
    if (!saveVault(nextEntries)) {
      toast.error("Could not write to localStorage", {
        description: "Storage may be blocked or full in this browser.",
      });
      return;
    }

    setEntries(nextEntries);
    setConfirmingDeleteId(null);
    resetForm();
    toast.success("Key saved to your vault", {
      description: `${entry.label} stays in this browser's localStorage.`,
    });
  };

  const handleRemove = (id: string) => {
    const entry = entries.find((item) => item.id === id);
    if (!entry) {
      setConfirmingDeleteId(null);
      return;
    }

    const nextEntries = entries.filter((item) => item.id !== id);
    if (!saveVault(nextEntries)) {
      toast.error("Could not update localStorage", {
        description: "Storage may be blocked or full in this browser.",
      });
      return;
    }

    setEntries(nextEntries);
    setConfirmingDeleteId(null);
    toast.success("Key removed", {
      description: `${entry.label} is no longer saved in this browser.`,
    });
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-ink text-paper">
      <header className="relative z-20 border-b border-white/10">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:h-[72px] lg:px-10">
          <Link
            href="/"
            aria-label="mikhail_fur, home"
            className="group flex items-center gap-2.5 rounded-full focus-visible:outline-offset-4"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-paper text-ink transition-transform duration-300 group-hover:-rotate-6">
              <FoxMark className="size-6" />
            </span>
            <span className="font-display text-2xl uppercase leading-none tracking-[0.02em]">
              mikhail_fur
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-paper/65 sm:inline-flex">
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              Local only
            </span>
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-medium text-paper transition-colors hover:border-paper hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to portfolio
            </Link>
          </div>
        </div>
      </header>

      <main className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="halftone pointer-events-none absolute -right-32 top-24 size-[32rem] rounded-full text-paper/10 opacity-70"
        />
        <div
          aria-hidden="true"
          className="speed-lines pointer-events-none absolute -left-28 top-[46rem] h-96 w-[34rem] rotate-12 text-paper/[0.05]"
        />

        <div className="relative mx-auto w-full max-w-[1440px] px-4 pb-20 pt-10 sm:px-6 sm:pb-24 sm:pt-14 lg:px-10 lg:pb-28 lg:pt-16">
          <section aria-labelledby="twofa-title">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
              <div>
                <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-paper/70">
                  <span className="pulse-dot size-1.5 rounded-full bg-paper" aria-hidden="true" />
                  TOTP / RFC 6238 / client-side
                </p>
                <h1
                  id="twofa-title"
                  className="mt-5 font-display uppercase leading-[0.8] sm:mt-6"
                >
                  <span className="block text-[clamp(4.5rem,11vw,10rem)] leading-[0.8]">2FA</span>
                  <span className="text-stroke-paper mt-1 block text-[clamp(2.9rem,7.4vw,6.75rem)] leading-[0.86] sm:mt-2">
                    Code vault
                  </span>
                </h1>
              </div>

              <div className="max-w-[39ch] lg:pb-2">
                <p className="text-base leading-relaxed text-paper/65 sm:text-lg">
                  Type a Base32 key or paste an{" "}
                  <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[0.85em] text-paper">
                    otpauth://
                  </code>{" "}
                  link to get a fresh TOTP code. Save the keys you use and they stay in this
                  browser&apos;s localStorage.
                </p>
                <div className="mt-4 flex flex-wrap gap-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-paper/55">
                  <span className="rounded-full border border-white/15 px-3 py-1.5">
                    SHA1 / SHA256 / SHA512
                  </span>
                  <span className="rounded-full border border-white/15 px-3 py-1.5">
                    6 to 10 digits
                  </span>
                  <span className="rounded-full border border-white/15 px-3 py-1.5">
                    30s default
                  </span>
                </div>
              </div>
            </div>
          </section>

          <div className="mt-10 grid gap-5 lg:mt-14 lg:grid-cols-12 lg:gap-6">
            <section
              aria-labelledby="key-entry-title"
              className="relative overflow-hidden rounded-[2rem] bg-paper p-6 text-ink sm:p-8 lg:col-span-7"
            >
              <div
                aria-hidden="true"
                className="halftone pointer-events-none absolute -right-12 -top-12 size-48 rounded-full text-ink/10"
              />

              <div className="relative">
                <div className="flex items-center justify-between gap-4">
                  <p className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-ink/65">
                    <span className="grid size-6 place-items-center rounded-full bg-ink font-mono text-[9px] text-paper">
                      01
                    </span>
                    Enter a key
                  </p>
                  <span className="rounded-full border-2 border-ink px-3 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em]">
                    Instant
                  </span>
                </div>

                <h2
                  id="key-entry-title"
                  className="mt-5 font-display text-[clamp(2.6rem,5vw,4.25rem)] uppercase leading-[0.86]"
                >
                  <span className="block">Paste it.</span>
                  <span className="text-stroke-ink block">Read the code.</span>
                </h2>
                <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-ink/65 sm:text-[15px]">
                  Plain Base32 keys work as-is. An otpauth:// link also brings its label, issuer,
                  algorithm, digits and period along.
                </p>

                <form onSubmit={handleSave} noValidate className="mt-7 space-y-5">
                  <div>
                    <label
                      htmlFor="totp-label"
                      className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70"
                    >
                      Account label{" "}
                      <span className="font-medium normal-case tracking-normal text-ink/45">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="totp-label"
                      data-testid="totp-label-input"
                      type="text"
                      value={labelInput}
                      onChange={(event) => setLabelInput(event.target.value)}
                      maxLength={MAX_TOTP_VAULT_LABEL_LENGTH}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="e.g. GitHub / work"
                      className="mt-2 h-12 w-full rounded-2xl border-2 border-ink/20 bg-paper px-4 text-[15px] font-medium text-ink placeholder:text-ink/35 transition-colors focus:border-ink focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-4">
                      <label
                        htmlFor="totp-key"
                        className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink/70"
                      >
                        2FA key or otpauth:// URI
                      </label>
                      <button
                        type="button"
                        onClick={() => setKeyVisible((visible) => !visible)}
                        aria-label={keyVisible ? "Hide key input" : "Show key input"}
                        aria-pressed={keyVisible}
                        className="inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60 transition-colors hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        {keyVisible ? (
                          <EyeOff className="size-3.5" aria-hidden="true" />
                        ) : (
                          <Eye className="size-3.5" aria-hidden="true" />
                        )}
                        {keyVisible ? "Hide" : "Show"}
                      </button>
                    </div>

                    <input
                      id="totp-key"
                      data-testid="totp-key-input"
                      type={keyVisible ? "text" : "password"}
                      value={keyInput}
                      onChange={(event) => setKeyInput(event.target.value)}
                      autoComplete="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      aria-invalid={inputError ? true : undefined}
                      aria-describedby="totp-key-help totp-key-error"
                      placeholder="JBSWY3DPEHPK3PXP or otpauth://totp/..."
                      className={cn(
                        "mt-2 h-14 w-full rounded-2xl border-2 bg-paper px-4 font-mono text-[13px] font-medium tracking-[0.02em] text-ink placeholder:text-ink/35 transition-colors focus:outline-none",
                        inputError
                          ? "border-ink border-dashed"
                          : "border-ink/20 focus:border-ink",
                      )}
                    />

                    <div
                      id="totp-key-help"
                      className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-relaxed text-ink/55"
                    >
                      <span>Base32 letters A-Z and digits 2-7. Spaces and dashes are ignored.</span>
                      <button
                        type="button"
                        onClick={() => {
                          setKeyInput(DEMO_SECRET);
                          setKeyVisible(true);
                        }}
                        data-testid="totp-demo-key"
                        className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        Try demo key
                      </button>
                    </div>

                    {inputError ? (
                      <p
                        id="totp-key-error"
                        role="alert"
                        data-testid="totp-key-error"
                        className="mt-3 flex items-start gap-2 rounded-2xl bg-ink px-4 py-3 text-[13px] font-medium leading-snug text-paper"
                      >
                        <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                        {inputError}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                    <button
                      type="submit"
                      disabled={!parsed || entries.length >= MAX_TOTP_VAULT_ENTRIES}
                      data-testid="totp-save-button"
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper transition-[background-color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink enabled:hover:-translate-y-0.5 enabled:hover:bg-coal disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <Save className="size-4" aria-hidden="true" />
                      Save to vault
                    </button>
                    {keyInput || labelInput ? (
                      <button
                        type="button"
                        onClick={resetForm}
                        data-testid="totp-clear-button"
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full border-2 border-ink/15 px-5 text-sm font-semibold text-ink/70 transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        <RotateCcw className="size-4" aria-hidden="true" />
                        Clear
                      </button>
                    ) : null}
                    <p className="font-mono text-[9.5px] uppercase leading-relaxed tracking-[0.13em] text-ink/50 sm:ml-auto sm:text-right">
                      Stored in
                      <br className="hidden sm:block" /> localStorage
                    </p>
                  </div>
                </form>
              </div>
            </section>

            <section
              aria-labelledby="live-preview-title"
              className="section-dark relative flex flex-col overflow-hidden rounded-[2rem] border-2 border-white/15 bg-ink-soft p-6 text-paper sm:p-8 lg:col-span-5"
            >
              <div
                aria-hidden="true"
                className="halftone pointer-events-none absolute -bottom-16 -right-16 size-56 rounded-full text-paper/10"
              />

              <div className="relative flex flex-1 flex-col">
                <div className="flex items-center justify-between gap-4">
                  <p className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-paper/65">
                    <span className="grid size-6 place-items-center rounded-full bg-paper font-mono text-[9px] text-ink">
                      02
                    </span>
                    Live code
                  </p>
                  <span
                    data-testid="totp-preview-timer"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-paper/65"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-1.5 rounded-full",
                        previewHasCode ? "pulse-dot bg-paper" : "bg-paper/30",
                      )}
                    />
                    {previewTimerLabel}
                  </span>
                </div>

                <div className="mt-8">
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/50">
                    TOTP / live preview
                  </p>
                  <h2
                    id="live-preview-title"
                    className="mt-2 break-words font-display text-[clamp(2.1rem,4.6vw,3.75rem)] uppercase leading-[0.9]"
                  >
                    {previewLabel}
                  </h2>
                  {previewIssuer ? (
                    <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/55">
                      Issuer / {previewIssuer}
                    </p>
                  ) : null}
                </div>

                <div className="mt-8 flex-1">
                  <p
                    data-testid="totp-preview-code"
                    aria-label={
                      previewTotp.code
                        ? previewTotp.code.split("").join(" ")
                        : parsed
                          ? "Code not ready yet"
                          : "No code yet"
                    }
                    className={cn(
                      "whitespace-nowrap font-mono text-[clamp(2.5rem,7.2vw,4.75rem)] font-bold leading-none tracking-[0.04em] tabular-nums lg:text-[clamp(2.75rem,4.8vw,4.25rem)]",
                      previewHasCode ? "text-paper" : "text-paper/25",
                    )}
                  >
                    {previewHasCode && previewTotp.code
                      ? formatTotpCode(previewTotp.code)
                      : "--- ---"}
                  </p>
                  {previewMessage ? (
                    <p className="mt-3 max-w-[42ch] text-sm leading-relaxed text-paper/55">
                      {previewMessage}
                    </p>
                  ) : null}
                </div>

                <div className="mt-5">
                  <div className="h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
                    <div
                      data-testid="totp-preview-progress"
                      className="h-full rounded-full bg-paper transition-[width] duration-200 ease-linear"
                      style={{ width: `${previewProgress}%` }}
                    />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-paper/50">
                    <span>{previewFooterLeft}</span>
                    <span>
                      {parsed
                        ? `${parsed.config.digits} digits / ${parsed.config.period}s / ${parsed.config.algorithm}`
                        : "SHA1 / 30s / 6 digits"}
                    </span>
                  </div>
                </div>

                <CopyCodeButton
                  code={previewTotp.code}
                  label={previewLabel}
                  testId="totp-preview-copy"
                  className="mt-6 h-12 w-full bg-paper px-5 text-ink focus-visible:outline-paper enabled:hover:bg-ash"
                />
              </div>
            </section>
          </div>

          <section
            aria-labelledby="vault-title"
            data-vault-ready={vaultReady ? "true" : "false"}
            className="relative mt-16 lg:mt-24"
          >
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
              <div>
                <p className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-paper/55">
                  <span className="grid size-6 place-items-center rounded-full bg-paper font-mono text-[9px] text-ink">
                    03
                  </span>
                  Saved keys
                </p>
                <h2
                  id="vault-title"
                  className="mt-3 font-display text-[clamp(3.2rem,7vw,6.5rem)] uppercase leading-[0.84]"
                >
                  <span className="text-stroke-paper">Your</span> vault
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 lg:pb-1.5">
                <span
                  data-testid="totp-vault-count"
                  className="inline-flex items-center gap-2 rounded-full border-2 border-paper bg-paper px-4 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink"
                >
                  <KeyRound className="size-3.5" aria-hidden="true" />
                  {entries.length} {entries.length === 1 ? "key" : "keys"} stored
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">
                  <LockKeyhole className="size-3.5" aria-hidden="true" />
                  localStorage
                </span>
              </div>
            </div>

            <div className="mt-8 lg:mt-10">
              {!vaultReady ? (
                <div
                  data-testid="totp-vault-loading"
                  aria-hidden="true"
                  className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
                >
                  {[0, 1, 2].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="h-80 animate-pulse rounded-[2rem] border border-white/10 bg-white/[0.04] p-6"
                    >
                      <div className="h-3 w-20 rounded-full bg-white/10" />
                      <div className="mt-5 h-8 w-2/3 rounded-full bg-white/10" />
                      <div className="mt-10 h-12 w-4/5 rounded-full bg-white/10" />
                      <div className="mt-8 h-1.5 w-full rounded-full bg-white/10" />
                      <div className="mt-8 flex gap-2">
                        <div className="h-10 w-28 rounded-full bg-white/10" />
                        <div className="h-10 w-28 rounded-full bg-white/10" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : entries.length === 0 ? (
                <div
                  data-testid="totp-vault-empty"
                  className="relative overflow-hidden rounded-[2rem] border-2 border-dashed border-white/20 bg-white/[0.03] px-6 py-12 text-center sm:py-16"
                >
                  <div
                    aria-hidden="true"
                    className="halftone pointer-events-none absolute -right-14 -top-14 size-48 rounded-full text-paper/10"
                  />
                  <span className="relative mx-auto grid size-14 place-items-center rounded-2xl bg-paper text-ink">
                    <KeyRound className="size-6" aria-hidden="true" />
                  </span>
                  <h3 className="relative mt-5 font-display text-3xl uppercase leading-none sm:text-4xl">
                    Nothing saved yet
                  </h3>
                  <p className="relative mx-auto mt-3 max-w-[50ch] text-sm leading-relaxed text-paper/60 sm:text-[15px]">
                    Enter a key in the generator above and choose Save to vault. It stays in this
                    browser&apos;s localStorage and shows up here with a live code next time.
                  </p>
                </div>
              ) : (
                <ul aria-label="Saved 2FA keys" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {entries.map((entry, index) => (
                    <VaultEntryCard
                      key={entry.id}
                      entry={entry}
                      index={index}
                      now={now}
                      confirming={confirmingDeleteId === entry.id}
                      onAskRemove={() => setConfirmingDeleteId(entry.id)}
                      onCancelRemove={() => setConfirmingDeleteId(null)}
                      onConfirmRemove={() => handleRemove(entry.id)}
                    />
                  ))}
                </ul>
              )}
            </div>
          </section>

          <aside
            aria-labelledby="storage-note-title"
            className="relative mt-14 overflow-hidden rounded-[2rem] border border-white/15 bg-ink-soft p-6 sm:mt-16 sm:p-8"
          >
            <div
              aria-hidden="true"
              className="speed-lines pointer-events-none absolute -bottom-10 right-0 h-36 w-72 rotate-12 text-paper/[0.05]"
            />
            <div className="relative grid gap-5 md:grid-cols-[auto_1fr] md:gap-6">
              <span className="grid size-12 place-items-center rounded-2xl bg-paper text-ink">
                <ShieldAlert className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-paper/55">
                  Read this once
                </p>
                <h2
                  id="storage-note-title"
                  className="mt-2 font-display text-[clamp(2rem,4vw,3rem)] uppercase leading-none"
                >
                  localStorage is convenient, not a safe
                </h2>
                <p className="mt-3 max-w-[85ch] text-sm leading-relaxed text-paper/65 sm:text-[15px]">
                  Saved keys are kept in this browser&apos;s localStorage as plain text. This page
                  has no backend for them and does not upload them, but anyone using this browser
                  profile can read them, and clearing site data wipes them. For accounts that
                  matter, keep the original key in a password manager and treat this vault as a
                  quick local tool.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <footer className="relative border-t border-white/10">
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2 px-4 py-6 font-mono text-[10px] uppercase tracking-[0.13em] text-paper/60 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
          <p>© 2026 mikhail_fur. 2FA vault, stored in this browser only.</p>
          <Link
            href="/"
            className="w-fit text-paper/75 underline decoration-white/25 underline-offset-4 transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
          >
            Back to the portfolio
          </Link>
        </div>
      </footer>

      <Toaster />
    </div>
  );
}

type VaultEntryCardProps = {
  entry: TotpVaultEntry;
  index: number;
  now: number | null;
  confirming: boolean;
  onAskRemove: () => void;
  onCancelRemove: () => void;
  onConfirmRemove: () => void;
};

function VaultEntryCard({
  entry,
  index,
  now,
  confirming,
  onAskRemove,
  onCancelRemove,
  onConfirmRemove,
}: VaultEntryCardProps) {
  const [secretVisible, setSecretVisible] = useState(false);
  const config = useMemo(() => toTotpConfig(entry), [entry]);
  const timing = now !== null ? getTotpTiming(entry.period, now) : null;
  const { code, error } = useTotpCode(config, timing?.counter ?? null);
  const progress = code && timing ? timing.progress : 0;
  const issuer =
    entry.issuer && entry.issuer.toLowerCase() !== entry.label.toLowerCase() ? entry.issuer : "";

  return (
    <li data-testid={`vault-entry-${entry.id}`}>
      <article className="relative flex h-full flex-col overflow-hidden rounded-[2rem] bg-paper p-5 text-ink sm:p-6">
        <div
          aria-hidden="true"
          className="halftone pointer-events-none absolute -bottom-10 -right-10 size-36 rounded-full text-ink/10"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink/50">
              Key {String(index + 1).padStart(2, "0")}
            </p>
            <h3 className="mt-1.5 break-words font-display text-[clamp(1.8rem,3vw,2.35rem)] uppercase leading-[0.92]">
              {entry.label}
            </h3>
            {issuer ? (
              <p className="mt-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-ink/55">
                Issuer / {issuer}
              </p>
            ) : null}
          </div>

          {confirming ? (
            <div
              role="group"
              aria-label={`Confirm removal of ${entry.label}`}
              className="flex shrink-0 flex-wrap items-center justify-end gap-1.5"
            >
              <button
                type="button"
                onClick={onConfirmRemove}
                data-testid={`vault-confirm-delete-${entry.id}`}
                className="h-9 rounded-full bg-ink px-3.5 text-xs font-semibold text-paper transition-colors hover:bg-coal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Remove
              </button>
              <button
                type="button"
                onClick={onCancelRemove}
                data-testid={`vault-cancel-delete-${entry.id}`}
                className="h-9 rounded-full border border-ink/25 px-3.5 text-xs font-semibold text-ink transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAskRemove}
              aria-label={`Remove ${entry.label} from vault`}
              data-testid={`vault-delete-${entry.id}`}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-ink/15 text-ink/65 transition-colors hover:border-ink hover:bg-ink hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="relative mt-6">
          <p
            data-testid={`vault-code-${entry.id}`}
            aria-label={
              code
                ? code.split("").join(" ")
                : error
                  ? "Code unavailable"
                  : "Generating code"
            }
            className={cn(
              "whitespace-nowrap font-mono text-[clamp(2.2rem,6vw,3.3rem)] font-bold leading-none tracking-[0.03em] tabular-nums",
              code ? "text-ink" : "text-ink/25",
            )}
          >
            {code ? formatTotpCode(code) : "--- ---"}
          </p>
        </div>

        <div className="relative mt-4">
          <div className="h-1.5 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
            <div
              data-testid={`vault-progress-${entry.id}`}
              className="h-full rounded-full bg-ink transition-[width] duration-200 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[9.5px] uppercase tracking-[0.13em] text-ink/55">
            <span data-testid={`vault-timer-${entry.id}`}>
              {code && timing
                ? `${timing.remainingSeconds}s left`
                : error
                  ? "Unavailable"
                  : "Generating"}
            </span>
            <span>
              {entry.algorithm} / {entry.period}s / {entry.digits} digits
            </span>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="relative mt-3 rounded-2xl bg-ink px-3.5 py-2.5 text-xs font-medium leading-snug text-paper"
          >
            {error}
          </p>
        ) : null}

        <div className="relative mt-auto pt-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-ink/10 pt-4">
            <button
              type="button"
              onClick={() => setSecretVisible((visible) => !visible)}
              aria-pressed={secretVisible}
              aria-label={
                secretVisible ? `Hide key for ${entry.label}` : `Show key for ${entry.label}`
              }
              data-testid={`vault-reveal-${entry.id}`}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/20 px-4 text-xs font-semibold text-ink/70 transition-colors hover:border-ink hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              {secretVisible ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
              {secretVisible ? "Hide key" : "Show key"}
            </button>
            <CopyCodeButton
              code={code}
              label={entry.label}
              testId={`vault-copy-${entry.id}`}
              className="h-10 bg-ink px-4 text-xs text-paper focus-visible:outline-ink enabled:hover:bg-coal"
            />
          </div>

          {secretVisible ? (
            <div className="mt-3 rounded-2xl bg-ink px-3.5 py-3 text-paper">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-paper/45">
                Base32 secret
              </p>
              <p
                data-testid={`vault-secret-${entry.id}`}
                className="mt-1.5 break-all font-mono text-[11.5px] leading-relaxed tracking-[0.04em]"
              >
                {entry.secret}
              </p>
            </div>
          ) : null}
        </div>
      </article>
    </li>
  );
}
