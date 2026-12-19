import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "@fontsource/anton/400.css";
import "@fontsource-variable/archivo";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { siteConfig } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: "%s | mikhail_fur",
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: "Mikhail", url: "https://github.com/mikhailfur" }],
  creator: "Mikhail",
  keywords: [
    "mikhail_fur",
    "Mikhail",
    "developer",
    "Incheon",
    "South Korea",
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
    "portfolio",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: "/",
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: "mikhail_fur, developer in Incheon, South Korea",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
  category: "technology",
};

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
};

// Vercel Analytics only exists on Vercel deployments. Skipping it elsewhere avoids
// a 404 for /_vercel/insights/script.js on local production servers.
const isVercelDeployment = process.env.VERCEL === "1";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        {isVercelDeployment ? <Analytics /> : null}
      </body>
    </html>
  );
}
