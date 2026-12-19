import { expect, test, type Page } from "@playwright/test";
import { mockYouTubePlayer, readYouTubeMock } from "./youtube-mock";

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

const SOCIALS: Array<{ id: string; label: string; handle: string; href: string }> = [
  {
    id: "github",
    label: "GitHub",
    handle: "@mikhailfur",
    href: "https://github.com/mikhailfur",
  },
  {
    id: "telegram",
    label: "Telegram",
    handle: "@dataisnotfound",
    href: "https://t.me/dataisnotfound",
  },
  {
    id: "discord-sensor",
    label: "DiscordSensor",
    handle: "discord-sensor.com",
    href: "https://discord-sensor.com/members/1029691592845578270",
  },
  {
    id: "namemc",
    label: "NameMC",
    handle: "MikhailFurry",
    href: "https://ru.namemc.com/profile/MikhailFurry",
  },
];

const CHARACTER_SHEETS = [
  {
    id: "kitsune",
    name: "Kitsune",
    tagline: "Wired on boss fights and a one-HP lead.",
    detail: "11/10",
  },
  {
    id: "neko",
    name: "Neko",
    tagline: "Loud opinions about spacing and basslines.",
    detail: "3/10",
  },
  {
    id: "usagi",
    name: "Usagi",
    tagline: "Quiet, unbothered and always three steps ahead.",
    detail: "forty-node ComfyUI graph",
  },
  {
    id: "inari",
    name: "Inari",
    tagline: "Reads YAML for fun and stays calm anyway.",
    detail: "9.9/10",
  },
] as const;

const pageErrors = new WeakMap<Page, string[]>();

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  pageErrors.set(page, errors);
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(`console.error: ${message.text()}`);
    }
  });
  return errors;
}

function expectedAge(): number {
  // The site rolls the age over at midnight in Incheon (UTC+9).
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const read = (type: "year" | "month" | "day") =>
    Number(parts.find((part) => part.type === type)?.value);
  const year = read("year");
  const month = read("month");
  const day = read("day");

  let age = year - 2007;
  if (month < 1 || (month === 1 && day < 2)) {
    age -= 1;
  }
  return age;
}

async function enterSite(page: Page) {
  await page.goto("/");
  await expect(page.getByTestId("entry-gate")).toBeVisible();
  await page.getByTestId("enter-button").click();
  await expect(page.getByTestId("entry-gate")).toHaveCount(0);
  await expect(page.locator("#site")).not.toHaveAttribute("inert", /.*/);
  await expect(page.locator("#site")).not.toHaveAttribute("aria-hidden", /.*/);
  await expect(page.getByTestId("music-player")).toBeVisible();
}

async function jumpTo(page: Page, selector: string, offset = 0) {
  await page.evaluate(
    ([targetSelector, topOffset]) => {
      const element = document.querySelector(targetSelector);
      if (!element) {
        throw new Error(`Missing element: ${targetSelector}`);
      }
      const top = element.getBoundingClientRect().top + window.scrollY - topOffset;
      window.scrollTo({ top, behavior: "instant" });
    },
    [selector, offset] as [string, number],
  );
}

test.beforeEach(async ({ page }) => {
  trackErrors(page);
  await mockYouTubePlayer(page);
});

test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page) ?? [], "browser errors collected during the test").toEqual([]);
});

test.describe("entry and soundtrack", () => {
  test("the gate keeps the site inert, focuses Click to enter and unlocks it on click", async ({
    page,
  }) => {
    await page.goto("/");

    const gate = page.getByTestId("entry-gate");
    await expect(gate).toBeVisible();
    await expect(page.getByRole("dialog", { name: /mikhail/i })).toBeVisible();

    const enterButton = page.getByTestId("enter-button");
    await expect(enterButton).toBeFocused();
    await expect(enterButton).toContainText("Click to enter");
    await expect(enterButton).toHaveAttribute("aria-disabled", "false");

    const site = page.locator("#site");
    await expect(site).toHaveAttribute("inert", "");
    await expect(site).toHaveAttribute("aria-hidden", "true");
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
      "hidden",
    );

    await enterButton.click();

    await expect(gate).toHaveCount(0);
    await expect(site).not.toHaveAttribute("inert", /.*/);
    await expect(site).not.toHaveAttribute("aria-hidden", /.*/);
    await expect(site).toBeFocused();

    await expect
      .poll(async () => (await readYouTubeMock(page)).players[0]?.state)
      .toBe(1);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Mikhail/i);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Fur/i);
  });

  test("the Lofi Girl live stream starts on entry and the player can pause, resume, mute and change volume", async ({
    page,
  }) => {
    await enterSite(page);

    const player = page.getByTestId("music-player");
    await expect(player).toContainText("Lofi Girl (Live)");
    await expect(player).toContainText(/Live 24\/7/i);
    await expect(player).toHaveAttribute("data-status", "ready");
    await expect(page.getByTestId("music-seek")).toHaveCount(0);
    await expect(page.locator("audio")).toHaveCount(0);

    const liveLink = page.getByTestId("music-youtube-link");
    await expect(liveLink).toHaveAttribute("href", "https://www.youtube.com/watch?v=4xDzrJKXOOY");
    await expect(liveLink).toHaveAttribute("target", "_blank");
    const rel = (await liveLink.getAttribute("rel")) ?? "";
    expect(rel).toContain("noopener");
    expect(rel).toContain("noreferrer");
    await expect(liveLink).toHaveAccessibleName(/Lofi Girl \(Live\) on YouTube/i);

    // The previous local MP3 is no longer shipped.
    const removedAudio = await page.request.get("/audio/2-phut-hon-funk.mp3");
    expect(removedAudio.status()).toBe(404);

    const host = page.getByTestId("youtube-player-host");
    await expect(host).toHaveAttribute("aria-hidden", "true");
    await expect(host.locator("iframe")).toHaveCount(1);
    await expect(host.locator("iframe")).toHaveAttribute(
      "src",
      /^https:\/\/www\.youtube\.com\/embed\/4xDzrJKXOOY\?/,
    );

    await expect
      .poll(async () => (await readYouTubeMock(page)).players[0]?.state)
      .toBe(1);
    const initial = await readYouTubeMock(page);
    expect(initial.players).toHaveLength(1);
    expect(initial.players[0]).toMatchObject({
      videoId: "4xDzrJKXOOY",
      volume: 80,
      muted: false,
      state: 1,
      destroyed: false,
    });
    expect(initial.players[0].playerVars).toMatchObject({
      autoplay: 0,
      controls: 0,
      playsinline: 1,
    });
    expect(
      initial.calls.some((call) => call.type === "create" && call.videoId === "4xDzrJKXOOY"),
    ).toBe(true);
    await expect(page.getByRole("button", { name: "Pause music" })).toBeVisible();

    await page.getByRole("button", { name: "Pause music" }).click();
    await expect
      .poll(async () => (await readYouTubeMock(page)).players[0]?.state)
      .toBe(2);
    await expect(page.getByRole("button", { name: "Play music" })).toBeVisible();
    expect((await readYouTubeMock(page)).calls.at(-1)).toMatchObject({ type: "pause", index: 0 });

    await page.getByRole("button", { name: "Play music" }).click();
    await expect
      .poll(async () => (await readYouTubeMock(page)).players[0]?.state)
      .toBe(1);
    await expect(page.getByRole("button", { name: "Pause music" })).toBeVisible();

    const volume = page.getByTestId("music-volume");
    const mute = page.getByTestId("music-mute");
    await expect(volume).toHaveValue("80");
    await expect(volume).toHaveAttribute("aria-valuetext", "80%");
    await expect(mute).toHaveAttribute("aria-label", "Mute music");
    await expect(mute).toHaveAttribute("data-muted", "false");

    await volume.fill("35");
    await expect
      .poll(async () => (await readYouTubeMock(page)).players[0]?.volume)
      .toBe(35);
    await expect(volume).toHaveAttribute("aria-valuetext", "35%");
    await expect(mute).toHaveAttribute("aria-label", "Mute music");

    await mute.click();
    await expect
      .poll(async () => (await readYouTubeMock(page)).players[0]?.muted)
      .toBe(true);
    await expect(mute).toHaveAttribute("aria-label", "Unmute music");
    await expect(mute).toHaveAttribute("data-muted", "true");
    await expect(volume).toHaveAttribute("aria-valuetext", "35%, muted");

    // Dragging to zero unmutes the player, then the speaker button restores the last audible level.
    await volume.fill("0");
    await expect
      .poll(async () => {
        const current = (await readYouTubeMock(page)).players[0];
        return current ? { volume: current.volume, muted: current.muted } : null;
      })
      .toEqual({ volume: 0, muted: false });
    await expect(mute).toHaveAttribute("aria-label", "Unmute music");
    await expect(volume).toHaveAttribute("aria-valuetext", "0%, muted");
    await expect(volume).toHaveValue("0");

    await mute.click();
    await expect
      .poll(async () => {
        const current = (await readYouTubeMock(page)).players[0];
        return current ? { volume: current.volume, muted: current.muted } : null;
      })
      .toEqual({ volume: 35, muted: false });
    await expect(mute).toHaveAttribute("aria-label", "Mute music");

    await volume.fill("65");
    await expect
      .poll(async () => (await readYouTubeMock(page)).players[0]?.volume)
      .toBe(65);
    await expect(volume).toHaveValue("65");
  });
});

test.describe("hero and metadata", () => {
  test("shows the confirmed identity, a self-updating age and working primary links", async ({
    page,
  }) => {
    await enterSite(page);

    const hero = page.locator("#top");
    const heading = hero.getByRole("heading", { level: 1 });
    await expect(heading).toContainText("Mikhail");
    await expect(heading).toContainText("Fur");
    await expect(hero).toContainText("Incheon, South Korea");
    await expect(hero).toContainText("@mikhail_fur");

    const age = String(expectedAge());
    const ages = await page.locator('[data-testid="age"]').allTextContents();
    expect(ages.length).toBeGreaterThanOrEqual(4);
    expect(new Set(ages)).toEqual(new Set([age]));

    const firstImage = hero.locator("img").first();
    await expect(firstImage).toHaveJSProperty("complete", true);
    expect(
      await firstImage.evaluate((image: HTMLImageElement) => image.naturalWidth),
    ).toBeGreaterThan(400);

    await expect(hero.getByRole("link", { name: /Explore the loadout/i })).toHaveAttribute(
      "href",
      "#stack",
    );
    await expect(hero.getByRole("link", { name: /Find me online/i })).toHaveAttribute(
      "href",
      "#links",
    );
  });

  test("rolls the displayed age over to 20 on the 2027 birthday at Incheon midnight", async ({
    page,
  }) => {
    // 20:00 on 1 January in US Pacific is already 00:00 on 2 January in Incheon.
    await page.clock.install({ time: new Date("2027-01-01T20:00:00-08:00") });
    await enterSite(page);

    const ages = await page.locator('[data-testid="age"]').allTextContents();
    expect(ages.length).toBeGreaterThanOrEqual(4);
    expect(new Set(ages)).toEqual(new Set(["20"]));
  });

  test("ships English metadata, Open Graph tags and discoverable routes", async ({ page }) => {
    await enterSite(page);

    expect(await page.title()).toBe("mikhail_fur | Developer in Incheon");
    expect(await page.locator("html").getAttribute("lang")).toBe("en");

    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description).toContain("Monochrome manga-arcade portfolio");
    expect(description).not.toMatch(/[А-Яа-яЁё]/);

    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      "mikhail_fur | Developer in Incheon",
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\.jpg$/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /mikhailfur\.vercel\.app\/?$/,
    );

    for (const assetPath of ["/og.jpg", "/robots.txt", "/sitemap.xml", "/avatar.webp"]) {
      const response = await page.request.get(assetPath);
      expect(response.status(), assetPath).toBe(200);
    }

    const sitemap = await page.request.get("/sitemap.xml");
    expect(await sitemap.text()).toContain("https://mikhailfur.vercel.app/");
  });

  test("renders English-only copy with no Cyrillic characters or em dashes", async ({ page }) => {
    await enterSite(page);
    const text = await page.locator("body").innerText();
    expect(text.length).toBeGreaterThan(500);
    expect(text).not.toMatch(/[А-Яа-яЁё]/);
    expect(text).not.toContain("—");
  });

  test("the custom 404 page stays on brand and links back home", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/404/);
    await expect(page.getByText("Lost in ink")).toBeVisible();
    const homeLink = page.getByRole("link", { name: "Back to the cover" });
    await expect(homeLink).toHaveAttribute("href", "/");
    await expect(page.getByTestId("entry-gate")).toHaveCount(0);

    // The browser logs the intentional 404 document as a console error; drop just that entry.
    const errors = pageErrors.get(page);
    if (errors) {
      for (let index = errors.length - 1; index >= 0; index -= 1) {
        if (errors[index].includes("status of 404")) {
          errors.splice(index, 1);
        }
      }
    }
  });
});

test.describe("stack loadout", () => {
  test("lists all ten tools and filters them by category with tabs", async ({ page }) => {
    await enterSite(page);
    await jumpTo(page, "#stack", 72);

    const section = page.locator("#stack");
    const panel = section.locator('[role="tabpanel"]:visible');

    await expect(section.getByRole("tab", { name: /^All\b/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(panel.locator("article")).toHaveCount(10);

    const allText = (await panel.locator("article").allInnerTexts()).join("\n").toUpperCase();
    for (const tool of REQUIRED_TECH) {
      expect(allText).toContain(tool.toUpperCase());
    }

    const filters = [
      {
        tab: /^Web\b/i,
        count: 3,
        present: ["Next.js", "Nuxt", "TypeScript"],
        absent: ["ComfyUI", "Docker"],
      },
      {
        tab: /^AI\b/i,
        count: 3,
        present: ["ComfyUI", "Ollama", "Python"],
        absent: ["Nuxt", "Kubernetes"],
      },
      {
        tab: /^Infra\b/i,
        count: 4,
        present: ["GoLang", "Kubernetes", "Dokploy", "Docker"],
        absent: ["Next.js", "Ollama"],
      },
    ];

    for (const filter of filters) {
      const tab = section.getByRole("tab", { name: filter.tab });
      await tab.click();
      await expect(tab).toHaveAttribute("aria-selected", "true");
      await expect(panel.locator("article")).toHaveCount(filter.count);

      const visibleText = (await panel.locator("article").allInnerTexts())
        .join("\n")
        .toUpperCase();
      for (const name of filter.present) {
        expect(visibleText).toContain(name.toUpperCase());
      }
      for (const name of filter.absent) {
        expect(visibleText).not.toContain(name.toUpperCase());
      }
    }

    await section.getByRole("tab", { name: /^Web\b/i }).click();
    await section.getByRole("tab", { name: /^Web\b/i }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(section.getByRole("tab", { name: /^AI\b/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(panel.locator("article")).toHaveCount(3);
  });
});

test.describe("interactive 3D core", () => {
  test("renders WebGL, switches render modes and handles spin, keyboard and drag input", async ({
    page,
  }) => {
    await enterSite(page);
    await jumpTo(page, "#core", 72);

    const canvasHost = page.getByTestId("core-canvas");
    await expect(canvasHost).toBeVisible();
    await expect(canvasHost.locator("canvas")).toHaveCount(1, { timeout: 15_000 });
    await expect
      .poll(() =>
        canvasHost
          .locator("canvas")
          .evaluate((canvas: HTMLCanvasElement) => canvas.width * canvas.height),
      )
      .toBeGreaterThan(50_000);
    await expect(page.getByText("WebGL is unavailable")).toHaveCount(0);

    const modes = ["Chrome", "Ink", "Wire"] as const;
    for (const mode of modes) {
      const button = page.getByRole("button", { name: mode, exact: true });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      for (const other of modes.filter((item) => item !== mode)) {
        await expect(page.getByRole("button", { name: other, exact: true })).toHaveAttribute(
          "aria-pressed",
          "false",
        );
      }
    }
    await page.getByRole("button", { name: "Chrome", exact: true }).click();

    const pauseSpin = page.getByRole("button", { name: "Pause automatic spin" });
    await expect(pauseSpin).toBeVisible();
    await pauseSpin.click();
    const resumeSpin = page.getByRole("button", { name: "Resume automatic spin" });
    await expect(resumeSpin).toHaveAttribute("aria-pressed", "true");

    await canvasHost.focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("button", { name: "Pause automatic spin" })).toBeVisible();

    const stage = page.getByTestId("core-stage");
    const beforeDrag = await stage.screenshot();
    const box = await canvasHost.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 + 130, box.y + box.height / 2 + 40, {
        steps: 8,
      });
      await page.mouse.up();
    }
    await page.waitForTimeout(500);
    const afterDrag = await stage.screenshot();
    expect(beforeDrag.equals(afterDrag)).toBe(false);

    await canvasHost.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
    await expect(canvasHost).toBeFocused();
  });
});

test.describe("character select", () => {
  test("opens every mascot sheet, shows full artwork and restores focus on close", async ({
    page,
  }) => {
    await enterSite(page);
    await jumpTo(page, "#party", 72);

    const party = page.locator("#party");
    for (const tag of ["FOX-BOY", "CAT GIRL", "BUNNY-BOY", "FOX GIRL"]) {
      await expect(party.getByText(tag, { exact: true })).toBeVisible();
    }
    await expect(page.locator('[data-testid^="character-card-"]')).toHaveCount(4);

    for (const sheet of CHARACTER_SHEETS) {
      const trigger = page.getByTestId(`character-card-${sheet.id}`);
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();

      const dialog = page.getByTestId("character-dialog");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("heading", { name: new RegExp(sheet.name, "i") })).toBeVisible();
      await expect(dialog).toContainText(sheet.tagline);
      await expect(dialog).toContainText(sheet.detail);

      const image = dialog.locator("img");
      await expect(image).toHaveJSProperty("complete", true);
      expect(
        await image.evaluate((element: HTMLImageElement) => element.naturalWidth),
      ).toBeGreaterThan(200);

      await dialog.getByRole("button", { name: "Close character sheet" }).click();
      await expect(dialog).toHaveCount(0);
    }

    const kitsune = page.getByTestId("character-card-kitsune");
    await kitsune.click();
    const dialog = page.getByTestId("character-dialog");
    await expect(dialog).toContainText("One more round. I'm warmed up.");
    await expect(dialog).toContainText("Mascot stats (not peer reviewed)");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(kitsune).toBeFocused();

    const inari = page.getByTestId("character-card-inari");
    await inari.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("character-dialog")).toBeVisible();
    await expect(
      page.getByTestId("character-dialog").getByRole("heading", { name: /inari/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Back to the roster" }).click();
    await expect(page.getByTestId("character-dialog")).toHaveCount(0);
  });
});

test.describe("links and calling card", () => {
  test("exposes the four social links, a local clock and a copy-handle toast", async ({ page }) => {
    await enterSite(page);
    await jumpTo(page, "#links", 72);

    const section = page.locator("#links");
    for (const social of SOCIALS) {
      const link = page.getByTestId(`social-link-${social.id}`);
      await expect(link).toHaveAttribute("href", social.href);
      await expect(link).toHaveAttribute("target", "_blank");
      const rel = (await link.getAttribute("rel")) ?? "";
      expect(rel).toContain("noopener");
      expect(rel).toContain("noreferrer");
      await expect(link).toContainText(social.label);
      await expect(link).toContainText(social.handle);
      await expect(link).toContainText("(opens in a new tab)");
    }

    await expect(section).toContainText("Incheon, South Korea");
    await expect(section).toContainText("UTC+9");
    await expect(page.getByTestId("incheon-time")).toHaveText(/^\d{2}:\d{2}$/);

    const copyButton = page.getByTestId("copy-handle");
    await expect(copyButton).toContainText("Copy handle");
    await copyButton.click();
    await expect(page.locator("[data-sonner-toast]")).toContainText("Handle copied");
    await expect(copyButton).toContainText("Copied to clipboard");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("mikhail_fur");
  });
});

test.describe("navigation and accessibility", () => {
  test("the skip link works, header links scroll and active section state updates", async ({
    page,
  }) => {
    await enterSite(page);

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to content" });
    await expect(skipLink).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();

    const header = page.locator("header").first();
    const githubLink = header.getByRole("link", { name: /GitHub profile/i });
    await expect(githubLink).toHaveAttribute("href", "https://github.com/mikhailfur");
    await expect(githubLink).toHaveAttribute("target", "_blank");

    const stackLink = header.getByRole("link", { name: "Stack", exact: true });
    await stackLink.click();
    await expect(stackLink).toHaveAttribute("aria-current", "location");
    await expect
      .poll(() =>
        page.evaluate(() => Math.round(document.getElementById("stack")!.getBoundingClientRect().top)),
      )
      .toBeGreaterThan(40);
    await expect
      .poll(() =>
        page.evaluate(() => Math.round(document.getElementById("stack")!.getBoundingClientRect().top)),
      )
      .toBeLessThan(100);

    const linksLink = header.getByRole("link", { name: "Links", exact: true });
    await linksLink.click();
    await expect(linksLink).toHaveAttribute("aria-current", "location");
  });

  test("every image has an alt attribute and every button has an accessible name", async ({
    page,
  }) => {
    await enterSite(page);

    const badImages = await page.locator("img").evaluateAll((images) =>
      images
        .filter((image) => !image.hasAttribute("alt"))
        .map((image) => image.getAttribute("src") ?? "unknown"),
    );
    expect(badImages).toEqual([]);

    const unnamedButtons = await page.locator("button").evaluateAll((buttons) =>
      buttons
        .filter((button) => {
          const label = button.getAttribute("aria-label")?.trim() ?? "";
          const text = button.textContent?.trim() ?? "";
          return label.length === 0 && text.length === 0;
        })
        .map((button) => button.outerHTML.slice(0, 120)),
    );
    expect(unnamedButtons).toEqual([]);
  });
});

test.describe("responsive coverage", () => {
  test("entry gate and site fit desktop, tablet and phone viewports without horizontal overflow", async ({
    browser,
  }) => {
    const viewports = [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 740 },
    ];

    for (const viewport of viewports) {
      const context = await browser.newContext({
        viewport,
        permissions: ["clipboard-read", "clipboard-write"],
      });
      const page = await context.newPage();
      const errors = trackErrors(page);
      await mockYouTubePlayer(page);

      await page.goto("/");
      await expect(page.getByTestId("entry-gate")).toBeVisible();

      const gateMetrics = await page.evaluate(() => {
        const gate = document.querySelector('[data-testid="entry-gate"]');
        const button = document.querySelector('[data-testid="enter-button"]')?.getBoundingClientRect();
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          gateScrolls: gate ? gate.scrollHeight > gate.clientHeight + 2 : true,
          button: button
            ? { top: button.top, bottom: button.bottom, left: button.left, right: button.right }
            : null,
        };
      });

      expect(gateMetrics.scrollWidth, `${viewport.width}x${viewport.height} gate width`).toBeLessThanOrEqual(
        gateMetrics.clientWidth + 1,
      );
      expect(gateMetrics.gateScrolls, `${viewport.width}x${viewport.height} gate fits vertically`).toBe(
        false,
      );
      expect(gateMetrics.button, `${viewport.width}x${viewport.height} enter button exists`).not.toBeNull();
      if (gateMetrics.button) {
        expect(gateMetrics.button.top).toBeGreaterThanOrEqual(0);
        expect(gateMetrics.button.bottom).toBeLessThanOrEqual(viewport.height + 1);
        expect(gateMetrics.button.left).toBeGreaterThanOrEqual(0);
        expect(gateMetrics.button.right).toBeLessThanOrEqual(viewport.width + 1);
      }

      await page.getByTestId("enter-button").click();
      await expect(page.getByTestId("entry-gate")).toHaveCount(0);
      await expect(page.locator("#site")).not.toHaveAttribute("inert", /.*/);

      const siteMetrics = await page.evaluate(() => {
        const heading = document.getElementById("hero-title")?.getBoundingClientRect();
        const desktopNav = document.querySelector('nav[aria-label="Main navigation"]');
        const menuButton = document.querySelector('button[aria-label="Open navigation menu"]');
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          heading: heading ? { left: heading.left, right: heading.right, top: heading.top } : null,
          desktopNavVisible: desktopNav ? getComputedStyle(desktopNav).display !== "none" : false,
          menuVisible: menuButton ? getComputedStyle(menuButton).display !== "none" : false,
        };
      });

      expect(siteMetrics.scrollWidth, `${viewport.width}x${viewport.height} site width`).toBeLessThanOrEqual(
        siteMetrics.clientWidth + 1,
      );
      expect(siteMetrics.heading).not.toBeNull();
      if (siteMetrics.heading) {
        expect(siteMetrics.heading.left).toBeGreaterThanOrEqual(0);
        expect(siteMetrics.heading.right).toBeLessThanOrEqual(viewport.width);
        expect(siteMetrics.heading.top).toBeLessThan(viewport.height);
      }

      if (viewport.width >= 1024) {
        expect(siteMetrics.desktopNavVisible).toBe(true);
        expect(siteMetrics.menuVisible).toBe(false);
      } else {
        expect(siteMetrics.desktopNavVisible).toBe(false);
        expect(siteMetrics.menuVisible).toBe(true);
      }

      expect(errors, `${viewport.width}x${viewport.height} browser errors`).toEqual([]);
      await context.close();
    }
  });
});

test.describe("mobile experience", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("menu sheet navigates, character sheet fits and the footer clears the music player", async ({
    page,
  }) => {
    await enterSite(page);

    await expect(page.getByRole("navigation", { name: "Main navigation" })).toBeHidden();
    const menuButton = page.getByRole("button", { name: "Open navigation menu" });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    const sheet = page.getByRole("dialog", { name: /menu/i });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("link", { name: /Party/i }).click();
    await expect(sheet).toHaveCount(0);

    await expect
      .poll(() =>
        page.evaluate(() => Math.round(document.getElementById("party")!.getBoundingClientRect().top)),
      )
      .toBeGreaterThan(40);
    await expect
      .poll(() =>
        page.evaluate(() => Math.round(document.getElementById("party")!.getBoundingClientRect().top)),
      )
      .toBeLessThan(100);

    await menuButton.click();
    await expect(page.getByRole("dialog", { name: /menu/i })).toBeVisible();
    await page.getByRole("button", { name: "Close navigation menu" }).click();
    await expect(page.getByRole("dialog", { name: /menu/i })).toHaveCount(0);

    const kitsuneCard = page.getByTestId("character-card-kitsune");
    await kitsuneCard.scrollIntoViewIfNeeded();
    await kitsuneCard.click();
    const sheetDialog = page.getByTestId("character-dialog");
    await expect(sheetDialog).toBeVisible();
    const dialogRect = await sheetDialog.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    });
    expect(dialogRect.x).toBeGreaterThanOrEqual(0);
    expect(dialogRect.x + dialogRect.width).toBeLessThanOrEqual(390.5);
    expect(dialogRect.y).toBeGreaterThanOrEqual(0);
    expect(dialogRect.y + dialogRect.height).toBeLessThanOrEqual(844.5);
    await sheetDialog.getByRole("button", { name: "Close character sheet" }).click();
    await expect(sheetDialog).toHaveCount(0);

    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await page.waitForTimeout(300);

    const footerMetrics = await page.evaluate(() => {
      const wordmark = document.querySelector("footer > p[aria-hidden='true']")?.getBoundingClientRect();
      const player = document.querySelector('[data-testid="music-player"]')?.getBoundingClientRect();
      return {
        wordmark: wordmark ? { top: wordmark.top, bottom: wordmark.bottom } : null,
        playerTop: player ? player.top : null,
      };
    });

    expect(footerMetrics.wordmark).not.toBeNull();
    expect(footerMetrics.playerTop).not.toBeNull();
    if (footerMetrics.wordmark && footerMetrics.playerTop !== null) {
      expect(footerMetrics.wordmark.bottom).toBeLessThanOrEqual(footerMetrics.playerTop + 1);
    }
    await expect(page.locator("footer")).toContainText("Incheon, South Korea");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("skips the gate exit animation and starts the 3D core with automatic spin paused", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByTestId("entry-gate")).toBeVisible();

    await page.getByTestId("enter-button").click();
    await expect(page.getByTestId("entry-gate")).toHaveCount(0, { timeout: 1500 });
    await expect(page.locator("#site")).not.toHaveAttribute("inert", /.*/);

    await expect
      .poll(async () => (await readYouTubeMock(page)).players[0]?.state)
      .toBe(1);

    await jumpTo(page, "#core", 72);
    const canvasHost = page.getByTestId("core-canvas");
    await expect(canvasHost.locator("canvas")).toHaveCount(1, { timeout: 15_000 });
    const resumeSpin = page.getByRole("button", { name: "Resume automatic spin" });
    await expect(resumeSpin).toBeVisible();
    await expect(resumeSpin).toHaveAttribute("aria-pressed", "true");
  });
});
