import { describe, expect, it } from "vitest";
import { BIRTH_DATE_ISO } from "./age";
import { siteDataSchema } from "./schemas";
import { characters, profile, siteData, socials, stack, soundtrack } from "./site-data";

const REQUIRED_TECH = [
  "Next.js",
  "Nuxt",
  "ComfyUI",
  "Ollama",
  "TypeScript",
  "Python",
  "GoLang",
  "Kubernetes",
  "Dokploy",
  "Docker",
];

const EXPECTED_SOCIALS = [
  ["github", "@mikhailfur", "https://github.com/mikhailfur"],
  ["telegram", "@dataisnotfound", "https://t.me/dataisnotfound"],
  [
    "discord-sensor",
    "discord-sensor.com",
    "https://discord-sensor.com/members/1029691592845578270",
  ],
  ["namemc", "MikhailFurry", "https://ru.namemc.com/profile/MikhailFurry"],
];

describe("site data", () => {
  it("parses through Zod without errors", () => {
    expect(siteDataSchema.safeParse(siteData).success).toBe(true);
  });

  it("contains the confirmed profile facts", () => {
    expect(profile.handle).toBe("mikhail_fur");
    expect(profile.displayName).toBe("Mikhail");
    expect(profile.birthDate).toBe("2007-01-02");
    expect(profile.birthDate).toBe(BIRTH_DATE_ISO);
    expect(profile.location.city).toBe("Incheon");
    expect(profile.location.country).toBe("South Korea");
    expect(profile.location.timeZone).toBe("Asia/Seoul");
    expect(soundtrack.title).toBe("Lofi Girl (Live)");
    expect(soundtrack.youtubeId).toBe("4xDzrJKXOOY");
    expect(soundtrack.url).toBe("https://www.youtube.com/watch?v=4xDzrJKXOOY");
  });

  it("has exactly the four requested social links over HTTPS", () => {
    expect(socials).toHaveLength(4);
    expect(socials.map((social) => [social.id, social.handle, social.href])).toEqual(EXPECTED_SOCIALS);
    for (const social of socials) {
      expect(social.href.startsWith("https://")).toBe(true);
    }
  });

  it("includes all ten requested technologies", () => {
    expect(stack.map((item) => item.name).toSorted()).toEqual(REQUIRED_TECH.toSorted());
    expect(stack.find((item) => item.id === "kubernetes")?.tag).toBe("k3s + k8s");
    expect(stack.find((item) => item.id === "nextjs")?.featured).toBe(true);
  });

  it("fills one complete twelve-column row per stack category", () => {
    for (const category of ["web", "ai", "infra"] as const) {
      const total = stack
        .filter((item) => item.category === category)
        .reduce((sum, item) => sum + item.columns, 0);
      expect(total).toBe(12);
    }
  });

  it("ships four original characters with femboy and anime girl mascots", () => {
    expect(characters.map((character) => character.name)).toEqual([
      "Kitsune",
      "Neko",
      "Usagi",
      "Inari",
    ]);
    expect(characters.map((character) => character.tag)).toEqual([
      "FOX-BOY",
      "CAT GIRL",
      "BUNNY-BOY",
      "FOX GIRL",
    ]);
    expect(characters.filter((character) => /femboy/i.test(character.species))).toHaveLength(2);
    expect(characters.filter((character) => /anime girl/i.test(character.species))).toHaveLength(2);
    for (const character of characters) {
      expect(character.stats).toHaveLength(3);
      expect(character.image).toBe(`/images/char-${character.id}.webp`);
      expect(character.bio.length).toBeGreaterThan(60);
    }
  });

  it("uses English-only copy without em dashes", () => {
    const serialized = JSON.stringify(siteData);
    expect(serialized).not.toMatch(/[А-Яа-яЁё]/);
    expect(serialized).not.toContain("—");
  });
});

describe("site schema guardrails", () => {
  it("rejects insecure social URLs", () => {
    const broken = structuredClone(siteData);
    broken.socials[0].href = "http://github.com/mikhailfur";
    expect(siteDataSchema.safeParse(broken).success).toBe(false);
  });

  it("rejects duplicate ids", () => {
    const duplicateTech = structuredClone(siteData);
    duplicateTech.stack[1].id = "nextjs" as never;
    expect(siteDataSchema.safeParse(duplicateTech).success).toBe(false);

    const duplicateSocial = structuredClone(siteData);
    duplicateSocial.socials[1].id = "github" as never;
    expect(siteDataSchema.safeParse(duplicateSocial).success).toBe(false);
  });

  it("rejects missing tools, characters and broken category rows", () => {
    const nineTools = structuredClone(siteData);
    nineTools.stack = nineTools.stack.slice(0, 9) as typeof nineTools.stack;
    expect(siteDataSchema.safeParse(nineTools).success).toBe(false);

    const threeCharacters = structuredClone(siteData);
    threeCharacters.characters = threeCharacters.characters.slice(0, 3) as typeof threeCharacters.characters;
    expect(siteDataSchema.safeParse(threeCharacters).success).toBe(false);

    const brokenRow = structuredClone(siteData);
    brokenRow.stack[0].columns = 3;
    expect(siteDataSchema.safeParse(brokenRow).success).toBe(false);
  });

  it("rejects malformed soundtrack metadata and bad birth dates", () => {
    const badId = structuredClone(siteData);
    badId.profile.soundtrack.youtubeId = "not-a-video";
    expect(siteDataSchema.safeParse(badId).success).toBe(false);

    const mismatchedUrl = structuredClone(siteData);
    mismatchedUrl.profile.soundtrack.url = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    expect(siteDataSchema.safeParse(mismatchedUrl).success).toBe(false);

    const insecureUrl = structuredClone(siteData);
    insecureUrl.profile.soundtrack.url = "http://www.youtube.com/watch?v=4xDzrJKXOOY";
    expect(siteDataSchema.safeParse(insecureUrl).success).toBe(false);

    const badBirthDate = structuredClone(siteData);
    badBirthDate.profile.birthDate = "02/01/2007";
    expect(siteDataSchema.safeParse(badBirthDate).success).toBe(false);
  });
});
