/**
 * Dependency-free TOTP (RFC 6238) helpers.
 *
 * Secrets are normalized to unpadded Base32 and codes are generated with the
 * browser's Web Crypto HMAC implementation. Nothing in this module touches the
 * network or storage.
 */

export const TOTP_ALGORITHMS = ["SHA1", "SHA256", "SHA512"] as const;
export type TotpAlgorithm = (typeof TOTP_ALGORITHMS)[number];

export const DEFAULT_TOTP_ALGORITHM: TotpAlgorithm = "SHA1";
export const DEFAULT_TOTP_DIGITS = 6;
export const DEFAULT_TOTP_PERIOD = 30;
export const MIN_TOTP_DIGITS = 6;
export const MAX_TOTP_DIGITS = 10;
export const MIN_TOTP_PERIOD = 1;
export const MAX_TOTP_PERIOD = 300;

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const HASH_NAMES: Record<TotpAlgorithm, string> = {
  SHA1: "SHA-1",
  SHA256: "SHA-256",
  SHA512: "SHA-512",
};

export type TotpConfig = {
  /** Normalized, unpadded Base32 secret. */
  secret: string;
  algorithm: TotpAlgorithm;
  digits: number;
  period: number;
};

export type ParsedTotpInput = {
  config: TotpConfig;
  /** Account label from an otpauth URI (issuer prefix removed), or "". */
  label: string;
  /** Issuer from an otpauth URI (query parameter or label prefix), or "". */
  issuer: string;
};

export type TotpTiming = {
  /** TOTP time-step counter for the current instant. */
  counter: number;
  /** Whole seconds until the next code, from 1 to the period. */
  remainingSeconds: number;
  /** Remaining share of the current step, from 0 to 100. */
  progress: number;
};

export class TotpInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TotpInputError";
  }
}

export function isTotpAlgorithm(value: string): value is TotpAlgorithm {
  return (TOTP_ALGORITHMS as readonly string[]).includes(value);
}

/**
 * Cleans a Base32 secret: trims it, ignores spaces and dashes, uppercases it
 * and strips optional trailing "=" padding. Throws TotpInputError when the
 * key cannot represent a whole number of bytes.
 */
export function normalizeBase32Secret(raw: string): string {
  const cleaned = raw.trim().replace(/[\s-]+/g, "").toUpperCase();
  if (!cleaned) {
    throw new TotpInputError("Enter a Base32 key.");
  }

  const match = /^([A-Z2-7]+)(=*)$/.exec(cleaned);
  if (!match) {
    throw new TotpInputError("That key contains characters outside Base32 (A-Z and 2-7).");
  }

  const secret = match[1];
  const padding = match[2];

  if (padding.length > 0) {
    const paddedLength = secret.length + padding.length;
    if (padding.length > 6 || paddedLength % 8 !== 0) {
      throw new TotpInputError("The Base32 padding on that key is not valid.");
    }
  }

  const remainder = secret.length % 8;
  if (remainder === 1 || remainder === 3 || remainder === 6) {
    throw new TotpInputError("That Base32 key is cut off. Check the key and try again.");
  }

  return secret;
}

function parseBoundedInteger(
  rawValue: string | null,
  fallback: number,
  min: number,
  max: number,
  errorMessage: string,
): number {
  if (rawValue === null || rawValue.trim() === "") {
    return fallback;
  }

  const trimmed = rawValue.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new TotpInputError(errorMessage);
  }

  const value = Number(trimmed);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new TotpInputError(errorMessage);
  }

  return value;
}

function parseOtpauthUri(raw: string): ParsedTotpInput {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new TotpInputError("That otpauth:// URI is not valid.");
  }

  if (url.protocol !== "otpauth:" || !url.hostname) {
    throw new TotpInputError("That otpauth:// URI is not valid.");
  }

  if (url.hostname.toLowerCase() !== "totp") {
    throw new TotpInputError("Only time-based TOTP keys are supported.");
  }

  const secretParam = url.searchParams.get("secret");
  if (!secretParam?.trim()) {
    throw new TotpInputError("That otpauth URI is missing its secret.");
  }
  const secret = normalizeBase32Secret(secretParam);

  const algorithmParam = (url.searchParams.get("algorithm") ?? DEFAULT_TOTP_ALGORITHM)
    .trim()
    .toUpperCase()
    .replace(/-/g, "");
  if (!isTotpAlgorithm(algorithmParam)) {
    throw new TotpInputError("Unsupported algorithm. Use SHA1, SHA256 or SHA512.");
  }

  const digits = parseBoundedInteger(
    url.searchParams.get("digits"),
    DEFAULT_TOTP_DIGITS,
    MIN_TOTP_DIGITS,
    MAX_TOTP_DIGITS,
    `Digits must be a whole number from ${MIN_TOTP_DIGITS} to ${MAX_TOTP_DIGITS}.`,
  );
  const period = parseBoundedInteger(
    url.searchParams.get("period"),
    DEFAULT_TOTP_PERIOD,
    MIN_TOTP_PERIOD,
    MAX_TOTP_PERIOD,
    `Period must be a whole number from ${MIN_TOTP_PERIOD} to ${MAX_TOTP_PERIOD} seconds.`,
  );

  let pathLabel = "";
  try {
    pathLabel = decodeURIComponent(url.pathname.replace(/^\/+/, "")).trim();
  } catch {
    throw new TotpInputError("The otpauth label is not valid.");
  }

  let issuer = (url.searchParams.get("issuer") ?? "").trim();
  let label = pathLabel;
  const separator = pathLabel.indexOf(":");
  if (separator >= 0) {
    const prefix = pathLabel.slice(0, separator).trim();
    label = pathLabel.slice(separator + 1).trim();
    if (!issuer) {
      issuer = prefix;
    }
  }

  return {
    config: { secret, algorithm: algorithmParam, digits, period },
    label: label.slice(0, 60),
    issuer: issuer.slice(0, 60),
  };
}

/**
 * Accepts a plain Base32 key or a complete otpauth://totp/... URI.
 * Plain keys use the standard SHA1 / 6 digits / 30 seconds defaults.
 */
export function parseTotpInput(raw: string): ParsedTotpInput {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new TotpInputError("Enter a Base32 key or an otpauth:// URI.");
  }

  if (/^otpauth:/i.test(trimmed)) {
    return parseOtpauthUri(trimmed);
  }

  return {
    config: {
      secret: normalizeBase32Secret(trimmed),
      algorithm: DEFAULT_TOTP_ALGORITHM,
      digits: DEFAULT_TOTP_DIGITS,
      period: DEFAULT_TOTP_PERIOD,
    },
    label: "",
    issuer: "",
  };
}

function decodeBase32(secret: string): Uint8Array<ArrayBuffer> {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;

  for (const character of secret) {
    const value = BASE32_ALPHABET.indexOf(character);
    if (value === -1) {
      throw new TotpInputError("That key contains characters outside Base32 (A-Z and 2-7).");
    }

    buffer = (buffer << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >>> bits) & 0xff);
    }
  }

  const decoded = new Uint8Array(bytes.length);
  decoded.set(bytes);
  return decoded;
}

/**
 * Generates a TOTP code for the given instant (defaults to now).
 * Uses HMAC-SHA1, HMAC-SHA256 or HMAC-SHA512 via Web Crypto.
 */
export async function generateTotpCode(
  config: TotpConfig,
  timestampMs: number = Date.now(),
): Promise<string> {
  if (!isTotpAlgorithm(config.algorithm)) {
    throw new TotpInputError("Unsupported algorithm. Use SHA1, SHA256 or SHA512.");
  }
  if (
    !Number.isInteger(config.digits) ||
    config.digits < MIN_TOTP_DIGITS ||
    config.digits > MAX_TOTP_DIGITS
  ) {
    throw new RangeError(
      `Digits must be a whole number from ${MIN_TOTP_DIGITS} to ${MAX_TOTP_DIGITS}.`,
    );
  }
  if (
    !Number.isInteger(config.period) ||
    config.period < MIN_TOTP_PERIOD ||
    config.period > MAX_TOTP_PERIOD
  ) {
    throw new RangeError(
      `Period must be a whole number from ${MIN_TOTP_PERIOD} to ${MAX_TOTP_PERIOD} seconds.`,
    );
  }
  if (!Number.isFinite(timestampMs) || timestampMs < 0) {
    throw new RangeError("timestampMs must be a non-negative finite number.");
  }

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new TotpInputError(
      "Web Crypto is unavailable in this browser, so codes cannot be generated.",
    );
  }

  const keyBytes = decodeBase32(normalizeBase32Secret(config.secret));
  const counter = Math.floor(timestampMs / 1000 / config.period);

  // RFC 4226 / 6238 move factor: an 8-byte big-endian counter.
  const message = new Uint8Array(8);
  const view = new DataView(message.buffer);
  view.setUint32(0, Math.floor(counter / 0x1_0000_0000), false);
  view.setUint32(4, counter >>> 0, false);

  const key = await subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: HASH_NAMES[config.algorithm] },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(await subtle.sign("HMAC", key, message));

  const offset = signature[signature.length - 1] & 0x0f;
  const binary =
    ((signature[offset] & 0x7f) << 24) |
    ((signature[offset + 1] & 0xff) << 16) |
    ((signature[offset + 2] & 0xff) << 8) |
    (signature[offset + 3] & 0xff);
  const code = (binary % 10 ** config.digits).toString().padStart(config.digits, "0");

  return code;
}

/** Time-step counter, seconds left and remaining progress for a period. */
export function getTotpTiming(period: number, timestampMs: number = Date.now()): TotpTiming {
  if (!Number.isInteger(period) || period < MIN_TOTP_PERIOD || period > MAX_TOTP_PERIOD) {
    throw new RangeError(
      `Period must be a whole number from ${MIN_TOTP_PERIOD} to ${MAX_TOTP_PERIOD} seconds.`,
    );
  }
  if (!Number.isFinite(timestampMs) || timestampMs < 0) {
    throw new RangeError("timestampMs must be a non-negative finite number.");
  }

  const periodMs = period * 1000;
  const elapsedMs = ((timestampMs % periodMs) + periodMs) % periodMs;
  const remainingMs = periodMs - elapsedMs;

  return {
    counter: Math.floor(timestampMs / periodMs),
    remainingSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
    progress: Math.min(100, Math.max(0, (remainingMs / periodMs) * 100)),
  };
}

/** Splits a code into two evenly sized groups for easier reading: 123 456. */
export function formatTotpCode(code: string): string {
  if (code.length <= 4) {
    return code;
  }
  const splitAt = Math.ceil(code.length / 2);
  return `${code.slice(0, splitAt)} ${code.slice(splitAt)}`;
}
