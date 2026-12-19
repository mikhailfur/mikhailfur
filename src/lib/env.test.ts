import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_URL, resolveSiteUrl, siteConfig } from "./env";

describe("resolveSiteUrl", () => {
  it("keeps a valid HTTPS URL and removes trailing slashes", () => {
    expect(resolveSiteUrl("https://mikhailfur.ru/")).toBe("https://mikhailfur.ru");
    expect(resolveSiteUrl("https://example.com/base///")).toBe("https://example.com/base");
  });

  it("falls back to the default deployment URL for empty or invalid values", () => {
    expect(resolveSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("")).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("not a url")).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl("javascript:alert(1)")).toBe(DEFAULT_SITE_URL);
  });

  it("exposes English-only site metadata", () => {
    expect(siteConfig.name).toBe("mikhail_fur");
    expect(siteConfig.locale).toBe("en_US");
    expect(siteConfig.description).not.toMatch(/[А-Яа-яЁё]/);
    expect(siteConfig.description).not.toContain("—");
  });
});
