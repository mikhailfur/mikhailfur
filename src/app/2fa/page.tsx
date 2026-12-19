import type { Metadata } from "next";
import { TwoFactorVault } from "@/components/site/two-factor-vault";

export const metadata: Metadata = {
  title: "2FA Code Vault",
  description:
    "Local-only TOTP generator. Enter a Base32 key or otpauth:// URI, get a fresh 2FA code, and keep keys in this browser's localStorage.",
  alternates: {
    canonical: "/2fa",
  },
  openGraph: {
    title: "2FA Code Vault | mikhail_fur",
    description:
      "Local-only TOTP generator with a localStorage vault. Keys never leave this browser through the page.",
    url: "/2fa",
  },
};

export default function TwoFactorPage() {
  return <TwoFactorVault />;
}
