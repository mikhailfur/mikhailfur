import { describe, expect, it } from "vitest";
import {
  TotpInputError,
  formatTotpCode,
  generateTotpCode,
  getTotpTiming,
  normalizeBase32Secret,
  parseTotpInput,
  type TotpAlgorithm,
  type TotpConfig,
} from "./totp";

const SHA1_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const SHA256_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA";
const SHA512_SECRET =
  "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNA";
const DEMO_SECRET = "JBSWY3DPEHPK3PXP";

function config(overrides: Partial<TotpConfig> = {}): TotpConfig {
  return {
    secret: SHA1_SECRET,
    algorithm: "SHA1",
    digits: 8,
    period: 30,
    ...overrides,
  };
}

describe("normalizeBase32Secret", () => {
  it("uppercases keys and ignores spaces, dashes and optional padding", () => {
    expect(normalizeBase32Secret("jbsw y3dp-ehpk 3pxp")).toBe(DEMO_SECRET);
    expect(normalizeBase32Secret("  mzxw6===  ")).toBe("MZXW6");
    expect(normalizeBase32Secret(SHA256_SECRET)).toBe(SHA256_SECRET);
    expect(normalizeBase32Secret(`${SHA256_SECRET}====`)).toBe(SHA256_SECRET);
  });

  it("rejects empty, non-Base32, badly padded and truncated keys", () => {
    expect(() => normalizeBase32Secret("   ")).toThrow(TotpInputError);
    expect(() => normalizeBase32Secret("JBSWY3DPEHPK3P1P")).toThrow(/outside Base32/);
    expect(() => normalizeBase32Secret("JBSWY3DP=HPK3PXP")).toThrow(/outside Base32/);
    expect(() => normalizeBase32Secret("MZXW6==")).toThrow(/padding/);
    expect(() => normalizeBase32Secret("MZXW6======")).toThrow(/padding/);
    expect(() => normalizeBase32Secret("A")).toThrow(/cut off/);
    expect(() => normalizeBase32Secret("ABCDEFGHI")).toThrow(/cut off/);
    expect(() => normalizeBase32Secret("ABCDEF")).toThrow(/cut off/);
  });
});

describe("parseTotpInput", () => {
  it("parses plain keys with standard TOTP defaults", () => {
    expect(parseTotpInput("jbsw y3dp ehpk 3pxp")).toEqual({
      config: {
        secret: DEMO_SECRET,
        algorithm: "SHA1",
        digits: 6,
        period: 30,
      },
      label: "",
      issuer: "",
    });
  });

  it("parses otpauth URIs including label, issuer and custom parameters", () => {
    const uri =
      "otpauth://totp/ACME%20Co:john@example.com?secret=JBSWY3DPEHPK3PXP&issuer=ACME%20Co&algorithm=sha-256&digits=8&period=60";
    expect(parseTotpInput(uri)).toEqual({
      config: {
        secret: DEMO_SECRET,
        algorithm: "SHA256",
        digits: 8,
        period: 60,
      },
      label: "john@example.com",
      issuer: "ACME Co",
    });
  });

  it("takes the issuer from the label prefix when the query omits it", () => {
    const uri = "otpauth://totp/GitHub:mikhail?secret=jbsw%20y3dp%20ehpk%203pxp";
    const parsed = parseTotpInput(uri);
    expect(parsed.issuer).toBe("GitHub");
    expect(parsed.label).toBe("mikhail");
    expect(parsed.config.secret).toBe(DEMO_SECRET);
    expect(parsed.config.algorithm).toBe("SHA1");
    expect(parsed.config.digits).toBe(6);
    expect(parsed.config.period).toBe(30);
  });

  it("keeps labels without a colon and plain issuer labels", () => {
    const accountOnly = parseTotpInput(
      `otpauth://totp/alice%40example.com?secret=${DEMO_SECRET}&issuer=Example`,
    );
    expect(accountOnly).toMatchObject({
      label: "alice@example.com",
      issuer: "Example",
    });

    const issuerOnly = parseTotpInput(`otpauth://totp/Example?secret=${DEMO_SECRET}`);
    expect(issuerOnly).toMatchObject({ label: "Example", issuer: "" });
  });

  it("accepts SHA512 and percent-encoded labels", () => {
    const parsed = parseTotpInput(
      `otpauth://totp/Studio%20Name:artist%20one?secret=${DEMO_SECRET}&algorithm=SHA512&digits=7&period=45&issuer=Studio%20Name`,
    );
    expect(parsed.label).toBe("artist one");
    expect(parsed.issuer).toBe("Studio Name");
    expect(parsed.config).toMatchObject({ algorithm: "SHA512", digits: 7, period: 45 });
  });

  it("rejects malformed URIs, HOTP links and out-of-range parameters", () => {
    expect(() => parseTotpInput("")).toThrow(/Enter a Base32/);
    expect(() => parseTotpInput("otpauth://totp/Example")).toThrow(/missing its secret/);
    expect(() => parseTotpInput("otpauth://hotp/Example?secret=JBSWY3DPEHPK3PXP")).toThrow(
      /Only time-based TOTP/,
    );
    expect(() => parseTotpInput("otpauth://totp/Example?secret=JBSWY3DPEHPK3PXP&digits=5")).toThrow(
      /Digits/,
    );
    expect(() => parseTotpInput("otpauth://totp/Example?secret=JBSWY3DPEHPK3PXP&digits=6.5")).toThrow(
      /Digits/,
    );
    expect(() => parseTotpInput("otpauth://totp/Example?secret=JBSWY3DPEHPK3PXP&period=0")).toThrow(
      /Period/,
    );
    expect(() => parseTotpInput("otpauth://totp/Example?secret=JBSWY3DPEHPK3PXP&period=301")).toThrow(
      /Period/,
    );
    expect(() =>
      parseTotpInput("otpauth://totp/Example?secret=JBSWY3DPEHPK3PXP&algorithm=MD5"),
    ).toThrow(/Unsupported algorithm/);
    expect(() => parseTotpInput("otpauth://totp/%E0%A4%A?secret=JBSWY3DPEHPK3PXP")).toThrow(
      /label is not valid/,
    );
    expect(() => parseTotpInput("otpauth://")).toThrow(/not valid/);
    expect(() => parseTotpInput("otpauth://[broken")).toThrow(/not valid/);
    expect(() => parseTotpInput("otpauth:not a url")).toThrow(/not valid/);
  });
});

describe("generateTotpCode (RFC 6238 vectors)", () => {
  const vectors: Array<{
    algorithm: TotpAlgorithm;
    secret: string;
    codes: Array<[number, string]>;
  }> = [
    {
      algorithm: "SHA1",
      secret: SHA1_SECRET,
      codes: [
        [59, "94287082"],
        [1111111109, "07081804"],
        [1111111111, "14050471"],
        [1234567890, "89005924"],
        [2000000000, "69279037"],
        [20000000000, "65353130"],
      ],
    },
    {
      algorithm: "SHA256",
      secret: SHA256_SECRET,
      codes: [
        [59, "46119246"],
        [1111111109, "68084774"],
        [1111111111, "67062674"],
        [1234567890, "91819424"],
        [2000000000, "90698825"],
        [20000000000, "77737706"],
      ],
    },
    {
      algorithm: "SHA512",
      secret: SHA512_SECRET,
      codes: [
        [59, "90693936"],
        [1111111109, "25091201"],
        [1111111111, "99943326"],
        [1234567890, "93441116"],
        [2000000000, "38618901"],
        [20000000000, "47863826"],
      ],
    },
  ];

  it.each(vectors)("matches the published $algorithm test vectors", async ({ algorithm, secret, codes }) => {
    for (const [seconds, expected] of codes) {
      const code = await generateTotpCode(
        config({ secret, algorithm, digits: 8, period: 30 }),
        seconds * 1000,
      );
      expect(code, `${algorithm} at ${seconds}`).toBe(expected);
    }
  });

  it("truncates to six digits by default and accepts millisecond timestamps", async () => {
    const sixDigitConfig = config({ digits: 6, secret: SHA1_SECRET });
    expect(await generateTotpCode(sixDigitConfig, 0)).toBe("755224");
    expect(await generateTotpCode(sixDigitConfig, 59_000)).toBe("287082");
    expect(await generateTotpCode(sixDigitConfig, 1234567890 * 1000)).toBe("005924");

    const parsed = parseTotpInput(DEMO_SECRET);
    const demoCode = await generateTotpCode(parsed.config, 1_700_000_000_000);
    expect(demoCode).toMatch(/^\d{6}$/);
  });

  it("handles custom periods and non-standard digit counts", async () => {
    expect(await generateTotpCode(config({ period: 60, digits: 7 }), 59_000)).toBe("4755224");
    expect(await generateTotpCode(config({ period: 60, digits: 10 }), 181_000)).toBe("1726969429");
    expect(await generateTotpCode(config({ period: 15, digits: 6 }), 29_500)).toBe("287082");
  });

  it("changes codes at the period boundary", async () => {
    expect(await generateTotpCode(config(), 29_999)).toBe("84755224");
    expect(await generateTotpCode(config(), 30_000)).toBe("94287082");
  });

  it("rejects invalid configs and timestamps", async () => {
    await expect(generateTotpCode(config({ digits: 5 }))).rejects.toThrow(RangeError);
    await expect(generateTotpCode(config({ period: 0 }))).rejects.toThrow(RangeError);
    await expect(generateTotpCode(config(), -1)).rejects.toThrow(RangeError);
    await expect(generateTotpCode(config(), Number.NaN)).rejects.toThrow(RangeError);
    await expect(generateTotpCode(config({ algorithm: "MD5" as TotpAlgorithm }))).rejects.toThrow(
      /Unsupported algorithm/,
    );
    await expect(generateTotpCode(config({ secret: "not base32!" }))).rejects.toThrow(
      TotpInputError,
    );
  });
});

describe("getTotpTiming", () => {
  it("reports the counter, seconds left and remaining progress", () => {
    expect(getTotpTiming(30, 0)).toEqual({ counter: 0, remainingSeconds: 30, progress: 100 });
    expect(getTotpTiming(30, 29_000)).toMatchObject({ counter: 0, remainingSeconds: 1 });
    expect(getTotpTiming(30, 29_999)).toMatchObject({ counter: 0, remainingSeconds: 1 });
    expect(getTotpTiming(30, 30_000)).toEqual({ counter: 1, remainingSeconds: 30, progress: 100 });
    expect(getTotpTiming(30, 59_500)).toMatchObject({ counter: 1, remainingSeconds: 1 });
    expect(getTotpTiming(30, 59_500).progress).toBeCloseTo(1.6667, 3);
    expect(getTotpTiming(60, 61_000)).toMatchObject({ counter: 1, remainingSeconds: 59 });
  });

  it("rejects invalid periods and timestamps", () => {
    expect(() => getTotpTiming(0, 0)).toThrow(RangeError);
    expect(() => getTotpTiming(30, -1)).toThrow(RangeError);
    expect(() => getTotpTiming(30, Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("formatTotpCode", () => {
  it("splits codes into two balanced groups", () => {
    expect(formatTotpCode("287082")).toBe("287 082");
    expect(formatTotpCode("94287082")).toBe("9428 7082");
    expect(formatTotpCode("4755224")).toBe("4755 224");
    expect(formatTotpCode("1726969429")).toBe("17269 69429");
    expect(formatTotpCode("1234")).toBe("1234");
    expect(formatTotpCode("")).toBe("");
  });
});
