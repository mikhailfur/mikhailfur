import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .refine((value) => {
      try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:";
      } catch {
        return false;
      }
    }, "NEXT_PUBLIC_SITE_URL must be a valid http or https URL")
    .optional(),
});

export const DEFAULT_SITE_URL = "https://mikhailfur.vercel.app";

/** Reads and validates NEXT_PUBLIC_SITE_URL, falling back to the Vercel deployment URL. */
export function resolveSiteUrl(rawValue: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: rawValue?.trim() || undefined,
  });

  if (!parsed.success || !parsed.data.NEXT_PUBLIC_SITE_URL) {
    return DEFAULT_SITE_URL;
  }

  return parsed.data.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
}

export const siteUrl = resolveSiteUrl();

export const siteConfig = {
  name: "mikhail_fur",
  title: "mikhail_fur | Developer in Incheon",
  description:
    "Monochrome manga-arcade portfolio of Mikhail (mikhail_fur), a developer from Incheon, South Korea. Web, local AI and self-hosted infrastructure.",
  url: siteUrl,
  ogImage: "/og.jpg",
  locale: "en_US",
  themeColor: "#070707",
} as const;
