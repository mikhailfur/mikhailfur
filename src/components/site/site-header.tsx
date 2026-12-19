"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { navItems } from "@/lib/navigation";
import { socials, soundtrack } from "@/lib/site-data";
import { cn } from "@/lib/utils";
import { FoxMark } from "./fox-mark";

const githubUrl = socials.find((social) => social.id === "github")?.href ?? "https://github.com/mikhailfur";

export function SiteHeader() {
  const [activeId, setActiveId] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let frame = 0;

    const updateActiveSection = () => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const marker = window.innerHeight * 0.42;
        let current = "";

        for (const item of navItems) {
          const section = document.getElementById(item.id);
          if (!section) {
            continue;
          }
          const rect = section.getBoundingClientRect();
          if (rect.top <= marker && rect.bottom > marker) {
            current = item.id;
            break;
          }
        }

        setActiveId(current);
      });
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-ink text-paper">
      <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px] lg:px-10">
        <a
          href="#top"
          aria-label="mikhail_fur, back to top"
          className="group flex items-center gap-2.5 rounded-full focus-visible:outline-offset-4"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-paper text-ink transition-transform duration-300 group-hover:-rotate-6">
            <FoxMark className="size-6" />
          </span>
          <span className="font-display text-2xl uppercase leading-none tracking-[0.02em]">
            mikhail_fur
          </span>
        </a>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1 lg:flex"
        >
          {navItems.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-offset-2",
                  isActive
                    ? "bg-paper text-ink"
                    : "text-paper/65 hover:bg-white/10 hover:text-paper",
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                asChild
                variant="ghost"
                size="icon"
                className="size-10 rounded-full border border-white/15 text-paper hover:bg-paper hover:text-ink"
              >
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub profile (opens in a new tab)"
                >
                  <SiGithub className="size-[1.15rem]" aria-hidden="true" />
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent
              side="bottom"
              sideOffset={10}
              className="border border-white/20 bg-ink font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-paper"
            >
              GitHub / @mikhailfur
            </TooltipContent>
          </Tooltip>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Open navigation menu"
                className="size-10 rounded-full border border-white/15 text-paper hover:bg-paper hover:text-ink lg:hidden"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              showCloseButton={false}
              className="w-[min(88vw,400px)] gap-0 border-l-2 border-paper/25 bg-ink p-0 text-paper sm:max-w-[400px]"
            >
              <SheetHeader className="flex-row items-center justify-between gap-4 border-b border-white/10 p-5 text-left">
                <div className="space-y-1">
                  <SheetTitle className="font-display text-3xl uppercase leading-none text-paper">
                    Menu
                  </SheetTitle>
                  <SheetDescription className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/65">
                    mikhail_fur / Incheon, KR
                  </SheetDescription>
                </div>
                <SheetClose asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Close navigation menu"
                    className="size-10 rounded-full border border-white/15 text-paper hover:bg-paper hover:text-ink"
                  >
                    <X className="size-5" aria-hidden="true" />
                  </Button>
                </SheetClose>
              </SheetHeader>

              <nav
                aria-label="Mobile navigation"
                className="flex flex-1 flex-col justify-center gap-1 overflow-y-auto px-4 py-6"
              >
                {navItems.map((item, index) => (
                  <SheetClose asChild key={item.id}>
                    <a
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={activeId === item.id ? "location" : undefined}
                      className="group flex items-center justify-between gap-4 rounded-2xl border-b border-white/10 px-3 py-4 font-display text-[2.6rem] uppercase leading-none text-paper/85 transition-colors hover:bg-paper hover:text-ink focus-visible:bg-paper focus-visible:text-ink"
                    >
                      {item.label}
                      <span className="font-mono text-[10px] tracking-[0.18em] opacity-65" aria-hidden="true">
                        0{index + 1}
                      </span>
                    </a>
                  </SheetClose>
                ))}
              </nav>

              <SheetFooter className="gap-3 border-t border-white/10 p-5">
                <Button
                  asChild
                  className="h-12 w-full rounded-full bg-paper text-sm font-semibold text-ink hover:bg-ash"
                >
                  <a
                    href={githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMenuOpen(false)}
                  >
                    Open GitHub
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </a>
                </Button>
                <p className="text-center font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
                  Sound on / {soundtrack.title}
                </p>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
