import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${siteUrl}/`,
      lastModified: "2026-12-20",
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${siteUrl}/2fa`,
      lastModified: "2026-12-20",
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];
}
