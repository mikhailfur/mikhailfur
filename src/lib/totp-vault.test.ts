import { describe, expect, it } from "vitest";
import { parseTotpInput } from "./totp";
import {
  MAX_TOTP_VAULT_ENTRIES,
  TOTP_VAULT_STORAGE_KEY,
  TOTP_VAULT_VERSION,
  createVaultEntry,
  hasTotpConfig,
  loadVault,
  parseVault,
  saveVault,
  toTotpConfig,
  totpVaultEntrySchema,
  type TotpVaultEntry,
  type VaultStorage,
} from "./totp-vault";

const DEMO_SECRET = "JBSWY3DPEHPK3PXP";
const OTHER_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const FIXED_NOW = 1_700_000_000_000;

function createMemoryStorage(): VaultStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem(key) {
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
  };
}

function makeEntry(index = 0): TotpVaultEntry {
  return createVaultEntry(parseTotpInput(DEMO_SECRET), {
    id: `key-${index}`,
    label: `Account ${index}`,
    now: FIXED_NOW + index,
  });
}

describe("createVaultEntry", () => {
  it("uses the standard defaults and a fallback label for plain keys", () => {
    expect(createVaultEntry(parseTotpInput("jbsw y3dp ehpk 3pxp"), { id: "id-1", now: 1234 })).toEqual({
      id: "id-1",
      label: "2FA key",
      issuer: "",
      secret: DEMO_SECRET,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      createdAt: 1234,
    });
  });

  it("keeps URI label and issuer, and lets a custom label win", () => {
    const parsed = parseTotpInput(
      "otpauth://totp/GitHub:mikhail?secret=JBSWY3DPEHPK3PXP&issuer=GitHub&digits=8&period=60&algorithm=SHA256",
    );

    expect(createVaultEntry(parsed, { id: "a", now: FIXED_NOW })).toMatchObject({
      label: "mikhail",
      issuer: "GitHub",
      algorithm: "SHA256",
      digits: 8,
      period: 60,
    });

    expect(createVaultEntry(parsed, { id: "b", now: FIXED_NOW, label: "  Work GitHub  " })).toMatchObject({
      label: "Work GitHub",
      issuer: "GitHub",
    });
  });

  it("falls back to the issuer when a URI has no account label", () => {
    const parsed = parseTotpInput(`otpauth://totp/?secret=${DEMO_SECRET}&issuer=Example`);
    expect(createVaultEntry(parsed, { id: "issuer-only", now: FIXED_NOW })).toMatchObject({
      label: "Example",
      issuer: "Example",
    });
  });

  it("generates unique ids and timestamps by default", () => {
    const first = createVaultEntry(parseTotpInput(DEMO_SECRET));
    const second = createVaultEntry(parseTotpInput(OTHER_SECRET));
    expect(first.id).not.toBe(second.id);
    expect(first.id.length).toBeGreaterThan(4);
    expect(Number.isInteger(first.createdAt)).toBe(true);
  });
});

describe("hasTotpConfig and toTotpConfig", () => {
  it("detects duplicates only when the full TOTP configuration matches", () => {
    const entry = createVaultEntry(parseTotpInput(DEMO_SECRET), { id: "dup", now: FIXED_NOW });
    const entries = [entry];

    expect(hasTotpConfig(entries, toTotpConfig(entry))).toBe(true);
    expect(hasTotpConfig(entries, parseTotpInput(DEMO_SECRET).config)).toBe(true);
    expect(hasTotpConfig(entries, parseTotpInput(OTHER_SECRET).config)).toBe(false);
    expect(
      hasTotpConfig(entries, { ...toTotpConfig(entry), digits: 8 }),
    ).toBe(false);
  });
});

describe("loadVault and saveVault", () => {
  it("round-trips entries through localStorage under the versioned key", () => {
    const storage = createMemoryStorage();
    const entries = [makeEntry(0), makeEntry(1)];

    expect(saveVault(entries, storage)).toBe(true);
    const raw = storage.data.get(TOTP_VAULT_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw!)).toEqual({ version: TOTP_VAULT_VERSION, entries });
    expect(loadVault(storage)).toEqual(entries);
  });

  it("returns an empty vault when nothing is stored and supports clearing", () => {
    const storage = createMemoryStorage();
    expect(loadVault(storage)).toEqual([]);
    expect(saveVault([makeEntry()], storage)).toBe(true);
    expect(loadVault(storage)).toHaveLength(1);
    expect(saveVault([], storage)).toBe(true);
    expect(loadVault(storage)).toEqual([]);
  });

  it("returns empty or false when storage is missing, blocked or full", () => {
    expect(loadVault(null)).toEqual([]);
    expect(saveVault([makeEntry()], null)).toBe(false);

    const throwingRead: VaultStorage = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("SecurityError");
      },
    };
    expect(loadVault(throwingRead)).toEqual([]);
    expect(saveVault([makeEntry()], throwingRead)).toBe(false);
  });

  it("refuses to write invalid entries or more than the vault limit", () => {
    const storage = createMemoryStorage();
    const bad = { ...makeEntry(), secret: "not base32!" };
    expect(saveVault([bad], storage)).toBe(false);
    expect(storage.data.size).toBe(0);

    const tooMany = Array.from({ length: MAX_TOTP_VAULT_ENTRIES + 1 }, (_, index) => makeEntry(index));
    expect(saveVault(tooMany, storage)).toBe(false);
    expect(storage.data.size).toBe(0);
  });
});

describe("parseVault", () => {
  it("ignores empty, corrupt, outdated and invalid payloads", () => {
    expect(parseVault(null)).toEqual([]);
    expect(parseVault("")).toEqual([]);
    expect(parseVault("{not json")).toEqual([]);
    expect(parseVault(JSON.stringify({ version: 2, entries: [makeEntry()] }))).toEqual([]);
    expect(parseVault(JSON.stringify({ version: 1, entries: "nope" }))).toEqual([]);
    expect(parseVault(JSON.stringify(null))).toEqual([]);
  });

  it("rejects entries with invalid secrets, algorithms, digits or periods", () => {
    const base = makeEntry();
    const invalidEntries = [
      { ...base, secret: "jbswy3dpehpk3pxp" },
      { ...base, secret: "JBSWY3DPEHPK3P1P" },
      { ...base, algorithm: "MD5" },
      { ...base, digits: 5 },
      { ...base, digits: 11 },
      { ...base, period: 0 },
      { ...base, period: 301 },
      { ...base, label: "   " },
      { ...base, id: "" },
    ];
    for (const entry of invalidEntries) {
      expect(totpVaultEntrySchema.safeParse(entry).success, JSON.stringify(entry)).toBe(false);
    }
  });

  it("drops duplicate ids and keeps the first valid entry", () => {
    const first = createVaultEntry(parseTotpInput(DEMO_SECRET), {
      id: "same",
      label: "First",
      now: FIXED_NOW,
    });
    const second = createVaultEntry(parseTotpInput(OTHER_SECRET), {
      id: "same",
      label: "Second",
      now: FIXED_NOW,
    });

    expect(parseVault(JSON.stringify({ version: 1, entries: [first, second] }))).toEqual([first]);
  });
});
