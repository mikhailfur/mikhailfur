"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TechCategory, TechItem, TechTone } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { TechIcon } from "./tech-icon";

type TabValue = "all" | TechCategory;

const TABS: ReadonlyArray<{ value: TabValue; label: string }> = [
  { value: "all", label: "All" },
  { value: "web", label: "Web" },
  { value: "ai", label: "AI" },
  { value: "infra", label: "Infra" },
];

const COLUMN_CLASSES: Record<TechItem["columns"], string> = {
  3: "lg:col-span-3",
  4: "lg:col-span-4",
  6: "lg:col-span-6",
};

const TONE_CLASSES: Record<TechTone, string> = {
  ink: "border-ink bg-ink text-paper",
  graphite: "border-ink bg-graphite text-paper",
  fog: "border-ink bg-fog text-ink",
  paper: "border-ink bg-paper text-ink",
};

const TAG_CLASSES: Record<TechTone, string> = {
  ink: "border-white/25 bg-white/10 text-paper",
  graphite: "border-white/20 bg-white/5 text-paper",
  fog: "border-ink/20 bg-paper/70 text-ink/70",
  paper: "border-ink/20 bg-ink/[0.04] text-ink/65",
};

function TechTile({ item }: { item: TechItem }) {
  const isDark = item.tone === "ink" || item.tone === "graphite";

  return (
    <article
      data-testid={`tech-tile-${item.id}`}
      className={cn(
        "group relative flex min-h-[210px] flex-col justify-between overflow-hidden rounded-[1.6rem] border-2 p-5 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_24px_40px_-26px_rgba(0,0,0,0.6)] xl:p-6",
        COLUMN_CLASSES[item.columns],
        TONE_CLASSES[item.tone],
        item.featured && "min-h-[236px] sm:min-h-[248px]",
      )}
    >
      {item.tone === "ink" ? (
        <div
          aria-hidden="true"
          className="halftone pointer-events-none absolute -right-8 -top-10 size-44 rounded-full text-paper/15"
        />
      ) : null}
      {item.tone === "graphite" ? (
        <div
          aria-hidden="true"
          className="speed-lines pointer-events-none absolute -bottom-10 -right-8 h-36 w-56 rotate-12 text-paper/10"
        />
      ) : null}
      {item.tone === "fog" ? (
        <div
          aria-hidden="true"
          className="halftone-fine pointer-events-none absolute -bottom-8 -right-8 size-36 rounded-full text-ink/15"
        />
      ) : null}

      <div className="relative flex items-start justify-between gap-2.5 xl:gap-4">
        <span
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-2xl border-2 xl:size-12",
            isDark
              ? "border-white/20 bg-white/5 text-paper"
              : "border-ink/15 bg-paper/70 text-ink",
          )}
        >
          <TechIcon id={item.id} className="size-5 xl:size-6" />
        </span>
        <span
          className={cn(
            "whitespace-nowrap rounded-full border px-2.5 py-1 text-right font-mono text-[9px] font-semibold uppercase tracking-[0.06em] xl:px-3 xl:text-[9.5px] xl:tracking-[0.12em]",
            TAG_CLASSES[item.tone],
          )}
        >
          {item.tag}
        </span>
      </div>

      <div className="relative mt-7">
        <h3
          className={cn(
            "font-display uppercase leading-[0.88]",
            item.featured
              ? "text-[clamp(3rem,5vw,4.5rem)]"
              : "text-[clamp(1.85rem,2.7vw,2.65rem)]",
          )}
        >
          {item.name}
        </h3>
        <p
          className={cn(
            "mt-2.5 max-w-[34ch] text-sm leading-relaxed sm:text-[15px]",
            isDark ? "text-paper/65" : "text-ink/65",
            item.featured && "max-w-[38ch] text-[15px] sm:text-base",
          )}
        >
          {item.note}
        </p>
      </div>
    </article>
  );
}

export function StackExplorer({ items }: { items: TechItem[] }) {
  const counts: Record<TabValue, number> = {
    all: items.length,
    web: items.filter((item) => item.category === "web").length,
    ai: items.filter((item) => item.category === "ai").length,
    infra: items.filter((item) => item.category === "infra").length,
  };

  return (
    <Tabs defaultValue="all" className="mt-10 gap-7 sm:mt-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <TabsList aria-label="Filter stack by category">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
              <span className="font-mono text-[10px] tabular-nums opacity-80">{counts[tab.value]}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-ink/65">
          Pick a lane. All ten stay in the toolbox.
        </p>
      </div>

      {TABS.map((tab) => (
        <TabsContent key={tab.value} value={tab.value} className="mt-0">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:gap-5">
            {items
              .filter((item) => tab.value === "all" || item.category === tab.value)
              .map((item) => (
                <TechTile key={item.id} item={item} />
              ))}
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
