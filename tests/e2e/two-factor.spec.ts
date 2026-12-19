import { expect, test, type Page } from "@playwright/test";
import { mockYouTubePlayer, readYouTubeMock } from "./youtube-mock";

const VAULT_KEY = "mikhail_fur.2fa.vault.v1";
const SHA1_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const DEMO_SECRET = "JBSWY3DPEHPK3PXP";
const SHA256_SECRET = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA";
const SHA256_URI = `otpauth://totp/ACME%20Co:john@example.com?secret=${SHA256_SECRET}&issuer=ACME%20Co&algorithm=SHA256&digits=8&period=30`;

type StoredEntry = {
  id: string;
  label: string;
  issuer: string;
  secret: string;
  algorithm: string;
  digits: number;
  period: number;
  createdAt: number;
};

type StoredVault = {
  version: number;
  entries: StoredEntry[];
};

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

async function openVault(page: Page) {
  await page.goto("/2fa");
  await expect(page.getByTestId("totp-vault-loading")).toHaveCount(0);
}

async function readStoredVault(page: Page): Promise<StoredVault | null> {
  return page.evaluate((storageKey) => {
    const raw = window.localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as StoredVault) : null;
  }, VAULT_KEY);
}

test.beforeEach(async ({ page }) => {
  trackErrors(page);
  await mockYouTubePlayer(page);
});

test.afterEach(async ({ page }) => {
  expect(pageErrors.get(page) ?? [], "browser errors collected during the test").toEqual([]);
});

test.describe("2FA vault page", () => {
  test("loads directly without the entry gate, with English copy and an empty local vault", async ({
    page,
  }) => {
    const response = await page.goto("/2fa");
    expect(response?.status()).toBe(200);

    await expect(page.getByTestId("entry-gate")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/2FA/i);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Code vault/i);
    expect(await page.title()).toBe("2FA Code Vault | mikhail_fur");
    expect(await page.locator("html").getAttribute("lang")).toBe("en");

    const header = page.locator("header");
    await expect(header.getByRole("link", { name: "Back to portfolio", exact: true })).toHaveAttribute(
      "href",
      "/",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/2fa$/);
    const sitemap = await page.request.get("/sitemap.xml");
    expect(await sitemap.text()).toContain("https://mikhailfur.vercel.app/2fa");

    await expect(page.getByTestId("totp-vault-loading")).toHaveCount(0);
    await expect(page.getByTestId("totp-vault-empty")).toBeVisible();
    await expect(page.getByTestId("totp-vault-count")).toContainText("0 keys stored");
    await expect(page.getByTestId("totp-key-input")).toHaveAttribute("type", "password");
    await expect(page.getByTestId("totp-save-button")).toBeDisabled();
    await expect(page.getByTestId("totp-preview-copy")).toBeDisabled();
    await expect(page.getByTestId("totp-preview-code")).toHaveText("--- ---");

    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/[А-Яа-яЁё]/);
    expect(text).not.toContain("—");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
    ).toBe(true);
  });

  test("generates RFC 6238 codes, copies raw digits, parses otpauth URIs and rolls over on time", async ({
    page,
  }) => {
    // Fixed time keeps timers running while Date.now() stays at 59 seconds after the epoch.
    await page.clock.setFixedTime(new Date(59_000));
    await openVault(page);

    const keyInput = page.getByTestId("totp-key-input");
    const labelInput = page.getByTestId("totp-label-input");
    const previewCode = page.getByTestId("totp-preview-code");
    const previewTimer = page.getByTestId("totp-preview-timer");
    const copyButton = page.getByTestId("totp-preview-copy");

    await expect(previewCode).toHaveText("--- ---");
    await keyInput.fill(SHA1_SECRET);
    await expect(previewCode).toHaveText("287 082");
    await expect(previewCode).toHaveAttribute("aria-label", "2 8 7 0 8 2");
    await expect(previewTimer).toContainText(/1s left/i);
    await expect(page.getByText("Refreshes every 30s", { exact: true })).toBeVisible();
    await expect(page.getByText("6 digits / 30s / SHA1", { exact: true })).toBeVisible();

    // Visibility toggle for the key field.
    await page.getByRole("button", { name: "Show key input" }).click();
    await expect(keyInput).toHaveAttribute("type", "text");
    await expect(keyInput).toHaveValue(SHA1_SECRET);
    await expect(page.getByRole("button", { name: "Hide key input" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "Hide key input" }).click();
    await expect(keyInput).toHaveAttribute("type", "password");

    // Copying puts the raw digits (no display spacing) on the clipboard.
    await copyButton.click();
    await expect(copyButton).toContainText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("287082");
    await expect(
      page.locator("[data-sonner-toast]").filter({ hasText: "Code copied" }).last(),
    ).toBeVisible();

    await labelInput.fill("Personal GitHub");
    await expect(page.getByRole("heading", { level: 2, name: "Personal GitHub" })).toBeVisible();

    // A full otpauth URI brings its own label, issuer, algorithm and digit count.
    await labelInput.fill("");
    await keyInput.fill(SHA256_URI);
    await expect(previewCode).toHaveText("4611 9246");
    await expect(
      page.getByRole("heading", { level: 2, name: "john@example.com" }),
    ).toBeVisible();
    await expect(page.getByText("Issuer / ACME Co", { exact: true })).toBeVisible();
    await expect(page.getByText("8 digits / 30s / SHA256", { exact: true })).toBeVisible();
    await expect(copyButton).toContainText("Copy code");
    await copyButton.click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("46119246");

    // Crossing into the next 30 second step replaces the code automatically.
    await keyInput.fill(SHA1_SECRET);
    await labelInput.fill("Rollover check");
    await expect(previewCode).toHaveText("287 082");
    await page.clock.setFixedTime(new Date(60_000));
    await expect(previewCode).toHaveText("359 152");
    await expect(previewTimer).toContainText(/30s left/i);
    await expect(page.getByText("Refreshes every 30s", { exact: true })).toBeVisible();

    // Invalid input shows a human error, a placeholder and disabled actions.
    await keyInput.fill("invalid!key");
    await expect(page.getByTestId("totp-key-error")).toBeVisible();
    await expect(page.getByTestId("totp-key-error")).toContainText("outside Base32");
    await expect(keyInput).toHaveAttribute("aria-invalid", "true");
    await expect(previewCode).toHaveText("--- ---");
    await expect(page.getByTestId("totp-save-button")).toBeDisabled();
    await expect(copyButton).toBeDisabled();

    // Clear empties both fields and resets the preview.
    await page.getByTestId("totp-clear-button").click();
    await expect(keyInput).toHaveValue("");
    await expect(labelInput).toHaveValue("");
    await expect(previewCode).toHaveText("--- ---");
    await expect(page.getByTestId("totp-key-error")).toHaveCount(0);

    // The demo button fills a valid public test key and immediately shows a code.
    await page.getByTestId("totp-demo-key").click();
    await expect(keyInput).toHaveValue(DEMO_SECRET);
    await expect(previewCode).toHaveText(/^\d{3} \d{3}$/);
    await expect(page.getByTestId("totp-save-button")).toBeEnabled();
  });

  test("saves keys to localStorage, survives reloads, reveals secrets and deletes with confirmation", async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date(59_000));
    await openVault(page);

    const keyInput = page.getByTestId("totp-key-input");
    const labelInput = page.getByTestId("totp-label-input");
    const count = page.getByTestId("totp-vault-count");
    const toasts = page.locator("[data-sonner-toast]");

    await labelInput.fill("GitHub main");
    await keyInput.fill(SHA1_SECRET);
    await expect(page.getByTestId("totp-preview-code")).toHaveText("287 082");
    await page.getByTestId("totp-save-button").click();

    await expect(toasts.filter({ hasText: "Key saved to your vault" }).last()).toBeVisible();
    await expect(keyInput).toHaveValue("");
    await expect(labelInput).toHaveValue("");
    await expect(count).toContainText("1 key stored");
    await expect(page.getByTestId("totp-vault-empty")).toHaveCount(0);

    const stored = await readStoredVault(page);
    expect(stored?.version).toBe(1);
    expect(stored?.entries).toHaveLength(1);
    const first = stored!.entries[0];
    expect(first).toMatchObject({
      label: "GitHub main",
      issuer: "",
      secret: SHA1_SECRET,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
    });
    expect(first.id.length).toBeGreaterThan(4);

    const firstEntry = page.getByTestId(`vault-entry-${first.id}`);
    await expect(firstEntry).toBeVisible();
    await expect(firstEntry).toContainText("GitHub main");
    await expect(page.getByTestId(`vault-code-${first.id}`)).toHaveText("287 082");
    await expect(page.getByTestId(`vault-timer-${first.id}`)).toContainText(/1s left/i);

    // Saved cards copy raw digits too.
    await page.getByTestId(`vault-copy-${first.id}`).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("287082");
    await expect(page.getByTestId(`vault-copy-${first.id}`)).toContainText("Copied");

    // The stored Base32 secret can be revealed and hidden again.
    await expect(page.getByTestId(`vault-reveal-${first.id}`)).toContainText("Show key");
    await expect(page.getByTestId(`vault-secret-${first.id}`)).toHaveCount(0);
    await page.getByTestId(`vault-reveal-${first.id}`).click();
    await expect(page.getByTestId(`vault-secret-${first.id}`)).toHaveText(SHA1_SECRET);
    await expect(page.getByTestId(`vault-reveal-${first.id}`)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByTestId(`vault-reveal-${first.id}`).click();
    await expect(page.getByTestId(`vault-secret-${first.id}`)).toHaveCount(0);

    // A reload restores the vault from localStorage and keeps generating codes.
    await page.reload();
    await expect(page.getByTestId("totp-vault-loading")).toHaveCount(0);
    await expect(count).toContainText("1 key stored");
    await expect(page.getByTestId(`vault-entry-${first.id}`)).toBeVisible();
    await expect(page.getByTestId(`vault-code-${first.id}`)).toHaveText("287 082");
    await expect(keyInput).toHaveValue("");

    // Saving an otpauth URI uses its account label and issuer.
    await keyInput.fill(SHA256_URI);
    await expect(page.getByTestId("totp-preview-code")).toHaveText("4611 9246");
    await page.getByTestId("totp-save-button").click();
    await expect(count).toContainText("2 keys stored");
    await expect(toasts.filter({ hasText: "Key saved to your vault" }).last()).toBeVisible();

    const afterSecond = await readStoredVault(page);
    expect(afterSecond?.entries).toHaveLength(2);
    const second = afterSecond!.entries[0];
    expect(second).toMatchObject({
      label: "john@example.com",
      issuer: "ACME Co",
      secret: SHA256_SECRET,
      algorithm: "SHA256",
      digits: 8,
      period: 30,
    });
    expect(afterSecond!.entries[1].id).toBe(first.id);

    const secondEntry = page.getByTestId(`vault-entry-${second.id}`);
    await expect(secondEntry).toContainText("john@example.com");
    await expect(secondEntry).toContainText("Issuer / ACME Co");
    await expect(page.getByTestId(`vault-code-${second.id}`)).toHaveText("4611 9246");
    await expect(page.getByTestId(`vault-timer-${second.id}`)).toContainText(/1s left/i);

    // The same secret with the same parameters cannot be added twice.
    await keyInput.fill(SHA1_SECRET);
    await labelInput.fill("Duplicate");
    await page.getByTestId("totp-save-button").click();
    await expect(toasts.filter({ hasText: "already in your vault" }).last()).toBeVisible();
    await expect(count).toContainText("2 keys stored");
    expect((await readStoredVault(page))?.entries).toHaveLength(2);
    await page.getByTestId("totp-clear-button").click();

    // Removing a key asks for confirmation; cancel keeps it, remove deletes it from storage.
    await page.getByTestId(`vault-delete-${first.id}`).click();
    await expect(page.getByTestId(`vault-confirm-delete-${first.id}`)).toBeVisible();
    await page.getByTestId(`vault-cancel-delete-${first.id}`).click();
    await expect(page.getByTestId(`vault-confirm-delete-${first.id}`)).toHaveCount(0);
    expect((await readStoredVault(page))?.entries).toHaveLength(2);

    await page.getByTestId(`vault-delete-${first.id}`).click();
    await page.getByTestId(`vault-confirm-delete-${first.id}`).click();
    await expect(page.getByTestId(`vault-entry-${first.id}`)).toHaveCount(0);
    await expect(count).toContainText("1 key stored");
    await expect(toasts.filter({ hasText: "Key removed" }).last()).toBeVisible();
    expect((await readStoredVault(page))?.entries.map((entry) => entry.id)).toEqual([second.id]);

    await page.getByTestId(`vault-delete-${second.id}`).click();
    await page.getByTestId(`vault-confirm-delete-${second.id}`).click();
    await expect(page.getByTestId(`vault-entry-${second.id}`)).toHaveCount(0);
    await expect(count).toContainText("0 keys stored");
    await expect(page.getByTestId("totp-vault-empty")).toBeVisible();
    expect((await readStoredVault(page))?.entries).toEqual([]);
  });

  test("ignores a corrupt localStorage payload instead of crashing", async ({ page }) => {
    await page.addInitScript((storageKey) => {
      window.localStorage.setItem(storageKey, "{not valid json");
    }, VAULT_KEY);
    await openVault(page);

    await expect(page.getByTestId("totp-vault-empty")).toBeVisible();
    await expect(page.getByTestId("totp-vault-count")).toContainText("0 keys stored");
  });
});

test.describe("2FA discovery and mobile layout", () => {
  test("the portfolio footer links to /2fa and the vault links back home", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("enter-button").click();
    await expect(page.getByTestId("entry-gate")).toHaveCount(0);

    const vaultLink = page.locator("footer").getByRole("link", { name: /2FA vault/i });
    await expect(vaultLink).toHaveAttribute("href", "/2fa");
    await vaultLink.click();

    await expect(page).toHaveURL(/\/2fa$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Code vault/i);
    await expect(page.getByTestId("totp-vault-loading")).toHaveCount(0);

    await page.locator("header").getByRole("link", { name: "Back to portfolio", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    // Client-side navigation restores the already-entered portfolio with the live stream playing.
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Mikhail/i);
    await expect(page.getByTestId("music-player")).toContainText("Lofi Girl (Live)");
    await expect
      .poll(async () => {
        const current = (await readYouTubeMock(page)).players.at(-1);
        return current ? { state: current.state, destroyed: current.destroyed } : null;
      })
      .toEqual({ state: 1, destroyed: false });
  });

  test.describe("phone viewport", () => {
    test.use({ viewport: { width: 360, height: 740 } });

    test("fits a 360px screen with a live preview and a saved key card", async ({ page }) => {
      await page.clock.setFixedTime(new Date(59_000));
      await openVault(page);

      const keyInput = page.getByTestId("totp-key-input");
      await keyInput.fill(SHA1_SECRET);
      await expect(page.getByTestId("totp-preview-code")).toHaveText("287 082");

      const previewMetrics = await page.evaluate(() => {
        const code = document.querySelector('[data-testid="totp-preview-code"]');
        const card = code?.closest("section");
        const codeRect = code?.getBoundingClientRect();
        const cardRect = card?.getBoundingClientRect();
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          fitsCode: code ? code.scrollWidth <= code.clientWidth + 1 : false,
          codeRight: codeRect?.right ?? null,
          cardRight: cardRect?.right ?? null,
        };
      });
      expect(previewMetrics.scrollWidth).toBeLessThanOrEqual(previewMetrics.clientWidth + 1);
      expect(previewMetrics.fitsCode).toBe(true);
      expect(previewMetrics.codeRight).not.toBeNull();
      if (previewMetrics.codeRight !== null && previewMetrics.cardRight !== null) {
        expect(previewMetrics.codeRight).toBeLessThanOrEqual(previewMetrics.cardRight);
      }

      await page.getByTestId("totp-label-input").fill("Phone account");
      await page.getByTestId("totp-save-button").click();
      await expect(page.getByTestId("totp-vault-count")).toContainText("1 key stored");

      const savedMetrics = await page.evaluate(() => {
        const card = document.querySelector('[data-testid^="vault-entry-"]');
        const code = card?.querySelector('[data-testid^="vault-code-"]');
        const codeRect = code?.getBoundingClientRect();
        const cardRect = card?.getBoundingClientRect();
        const copy = card?.querySelector('[data-testid^="vault-copy-"]');
        const copyRect = copy?.getBoundingClientRect();
        return {
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
          fitsCode: code ? code.scrollWidth <= code.clientWidth + 1 : false,
          codeRight: codeRect?.right ?? null,
          cardRight: cardRect?.right ?? null,
          copyRight: copyRect?.right ?? null,
        };
      });
      expect(savedMetrics.scrollWidth).toBeLessThanOrEqual(savedMetrics.clientWidth + 1);
      expect(savedMetrics.fitsCode).toBe(true);
      expect(savedMetrics.codeRight).not.toBeNull();
      if (savedMetrics.codeRight !== null && savedMetrics.cardRight !== null) {
        expect(savedMetrics.codeRight).toBeLessThanOrEqual(savedMetrics.cardRight);
      }
      if (savedMetrics.copyRight !== null) {
        expect(savedMetrics.copyRight).toBeLessThanOrEqual(360);
      }

      await expect(page.locator("header").getByRole("link", { name: "Back to portfolio", exact: true })).toBeVisible();
      await expect(page.getByTestId("totp-vault-count")).toBeVisible();
    });
  });
});
