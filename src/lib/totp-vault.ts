import { z } from "zod";
import {
  TOTP_ALGORITHMS,
  normalizeBase32Secret,
  type ParsedTotpInput,
  type TotpConfig,
} from "@/lib/totp";

export const TOTP_VAULT_STORAGE_KEY = "mikhail_fur.2fa.vault.v1";
export const TOTP_VAULT_VERSION = 1;
export const MAX_TOTP_VAULT_ENTRIES = 100;
export const MAX_TOTP_VAULT_LABEL_LENGTH = 60;

export type VaultStorage = Pick<Storage, "getItem" | "setItem">;

const canonicalSecretSchema = z
  .string()
  .min(1)
  .max(256)
  .refine(
    (value) => {
      try {
        return normalizeBase32Secret(value) === value;
      } catch {
        return false;
      }
    },
    { message: "Secret must be canonical, unpadded Base32" },
  );

export const totpVaultEntrySchema = z.object({
  id: z.string().trim().min(1).max(80),
  label: z.string().trim().min(1).max(MAX_TOTP_VAULT_LABEL_LENGTH),
  issuer: z.string().trim().max(MAX_TOTP_VAULT_LABEL_LENGTH),
  secret: canonicalSecretSchema,
  algorithm: z.enum(TOTP_ALGORITHMS),
  digits: z.number().int().min(6).max(10),
  period: z.number().int().min(1).max(300),
  createdAt: z.number().int().nonnegative(),
});

export const totpVaultSchema = z.object({
  version: z.literal(TOTP_VAULT_VERSION),
  entries: z.array(totpVaultEntrySchema).max(MAX_TOTP_VAULT_ENTRIES),
});

export type TotpVaultEntry = z.infer<typeof totpVaultEntrySchema>;

export type CreateVaultEntryOptions = {
  /** Custom label typed by the visitor. Falls back to the URI label or issuer. */
  label?: string;
  now?: number;
  /** Override for deterministic tests. */
  id?: string;
};

function generateEntryId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `key-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createVaultEntry(
  parsed: ParsedTotpInput,
  options: CreateVaultEntryOptions = {},
): TotpVaultEntry {
  const label = (options.label?.trim() || parsed.label || parsed.issuer || "2FA key").slice(
    0,
    MAX_TOTP_VAULT_LABEL_LENGTH,
  );

  return totpVaultEntrySchema.parse({
    id: options.id?.trim() || generateEntryId(),
    label,
    issuer: parsed.issuer.slice(0, MAX_TOTP_VAULT_LABEL_LENGTH),
    secret: parsed.config.secret,
    algorithm: parsed.config.algorithm,
    digits: parsed.config.digits,
    period: parsed.config.period,
    createdAt: Math.floor(options.now ?? Date.now()),
  });
}

export function toTotpConfig(entry: TotpVaultEntry): TotpConfig {
  return {
    secret: entry.secret,
    algorithm: entry.algorithm,
    digits: entry.digits,
    period: entry.period,
  };
}

export function hasTotpConfig(entries: readonly TotpVaultEntry[], config: TotpConfig): boolean {
  return entries.some(
    (entry) =>
      entry.secret === config.secret &&
      entry.algorithm === config.algorithm &&
      entry.digits === config.digits &&
      entry.period === config.period,
  );
}

/** Parses serialized vault JSON. Corrupt, outdated or unsafe data is ignored. */
export function parseVault(raw: string | null): TotpVaultEntry[] {
  if (!raw) {
    return [];
  }

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }

  const parsed = totpVaultSchema.safeParse(data);
  if (!parsed.success) {
    return [];
  }

  const seenIds = new Set<string>();
  const entries: TotpVaultEntry[] = [];
  for (const entry of parsed.data.entries) {
    if (seenIds.has(entry.id)) {
      continue;
    }
    seenIds.add(entry.id);
    entries.push(entry);
  }
  return entries;
}

function defaultVaultStorage(): VaultStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function loadVault(storage: VaultStorage | null = defaultVaultStorage()): TotpVaultEntry[] {
  if (!storage) {
    return [];
  }

  try {
    return parseVault(storage.getItem(TOTP_VAULT_STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Writes the vault to storage. Returns false when storage is blocked or full. */
export function saveVault(
  entries: readonly TotpVaultEntry[],
  storage: VaultStorage | null = defaultVaultStorage(),
): boolean {
  if (!storage) {
    return false;
  }

  const parsed = totpVaultSchema.safeParse({
    version: TOTP_VAULT_VERSION,
    entries,
  });
  if (!parsed.success) {
    return false;
  }

  try {
    storage.setItem(TOTP_VAULT_STORAGE_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}
