import { AboutSection } from "@/components/site/about-section";
import { CoreSection } from "@/components/site/core-section";
import { Hero } from "@/components/site/hero";
import { LinksSection } from "@/components/site/links-section";
import { PartySection } from "@/components/site/party-section";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SiteShell } from "@/components/site/site-shell";
import { StackSection } from "@/components/site/stack-section";

export default function Home() {
  return (
    <SiteShell>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <AboutSection />
        <StackSection />
        <CoreSection />
        <PartySection />
        <LinksSection />
      </main>
      <SiteFooter />
    </SiteShell>
  );
}
