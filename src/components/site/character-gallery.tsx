"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Character } from "@/lib/schemas";
import { cn } from "@/lib/utils";

export function CharacterGallery({ characters }: { characters: Character[] }) {
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<Character["id"] | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  // Keep the last sheet mounted while the dialog animates out.
  const activeCharacter = characters.find((character) => character.id === activeId) ?? characters[0];

  const openSheet = (id: Character["id"], trigger: HTMLButtonElement) => {
    lastTriggerRef.current = trigger;
    setActiveId(id);
    setOpen(true);
  };

  return (
    <>
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 xl:gap-5 xl:pb-12">
        {characters.map((character, index) => (
          <li key={character.id} className={cn("h-full", index % 2 === 1 && "xl:mt-12")}>
            <button
              type="button"
              onClick={(event) => openSheet(character.id, event.currentTarget)}
              aria-haspopup="dialog"
              aria-label={`Open ${character.name} character sheet`}
              data-testid={`character-card-${character.id}`}
              className="group block w-full rounded-[1.75rem] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink"
            >
              <div className="overflow-hidden rounded-[1.75rem] border-2 border-ink bg-paper transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1.5 group-hover:shadow-[0_28px_46px_-26px_rgba(0,0,0,0.55)]">
                <div className="relative aspect-[3/4] overflow-hidden border-b-2 border-ink bg-paper">
                  <Image
                    src={character.image}
                    alt={character.imageAlt}
                    fill
                    sizes="(min-width: 1280px) 22vw, (min-width: 640px) 46vw, 92vw"
                    className="object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.035]"
                  />
                  <span className="absolute left-3 top-3 rounded-full border-2 border-ink bg-paper px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-ink shadow-[0_10px_24px_-12px_rgba(0,0,0,0.55)]">
                    {character.tag}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 bg-paper p-4 text-ink transition-colors duration-300 group-hover:bg-ink group-hover:text-paper sm:p-5">
                  <div className="min-w-0">
                    <span className="block font-display text-[2.15rem] uppercase leading-[0.9]">
                      {character.name}
                    </span>
                    <span className="mt-1.5 block font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] opacity-60">
                      {character.role}
                    </span>
                    <span className="mt-2 block text-[13px] leading-snug opacity-75">
                      {character.tagline}
                    </span>
                  </div>
                  <span
                    aria-hidden="true"
                    className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-current"
                  >
                    <ArrowUpRight className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          data-testid="character-dialog"
          onCloseAutoFocus={(event) => {
            // The cards open the dialog through controlled state, so return focus by hand.
            event.preventDefault();
            lastTriggerRef.current?.focus();
          }}
          className="flex max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-5xl flex-col gap-0 overflow-hidden rounded-[2rem] border-2 border-ink bg-paper p-0 text-ink ring-0 sm:max-w-5xl"
        >
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close character sheet"
              className="absolute right-3 top-3 z-30 size-11 rounded-full border-2 border-ink bg-paper text-ink shadow-[0_10px_24px_-12px_rgba(0,0,0,0.6)] hover:bg-ink hover:text-paper sm:right-4 sm:top-4"
            >
              <X className="size-5" aria-hidden="true" />
            </Button>
          </DialogClose>

          <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)]">
            <div className="relative aspect-[3/4] border-b-2 border-ink bg-paper md:aspect-auto md:min-h-[560px] md:border-b-0 md:border-r-2">
              <Image
                src={activeCharacter.image}
                alt={activeCharacter.imageAlt}
                fill
                sizes="(min-width: 768px) 40vw, 92vw"
                className="object-cover object-top"
              />
            </div>

            <div className="flex flex-col p-5 pb-7 sm:p-7 sm:pb-8 md:p-8 lg:p-10">
              <div className="flex flex-wrap items-center gap-2 pr-12">
                <span className="rounded-full border-2 border-ink bg-ink px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-paper">
                  {activeCharacter.tag}
                </span>
                <span className="rounded-full border border-ink/20 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60">
                  {activeCharacter.species}
                </span>
              </div>

              <DialogHeader className="mt-4 gap-2 text-left">
                <DialogTitle className="font-display text-[clamp(3.4rem,6vw,5.2rem)] uppercase leading-[0.85] text-ink">
                  {activeCharacter.name}
                </DialogTitle>
                <DialogDescription className="text-base font-medium leading-snug text-ink/70">
                  {activeCharacter.tagline}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-5 rounded-2xl bg-ink p-4 text-paper sm:p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/65">
                  Quote
                </p>
                <p className="mt-1.5 text-lg font-semibold leading-snug tracking-[-0.01em] sm:text-xl">
                  &ldquo;{activeCharacter.quote}&rdquo;
                </p>
              </div>

              <p className="mt-5 text-[15px] leading-relaxed text-ink/75">{activeCharacter.bio}</p>

              <dl className="mt-6 grid gap-4 border-t-2 border-ink pt-5 sm:grid-cols-2">
                <div>
                  <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/65">
                    Class
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">{activeCharacter.role}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/65">
                    Loadout
                  </dt>
                  <dd className="mt-1 text-sm leading-relaxed text-ink/75">
                    {activeCharacter.loadout}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/65">
                    Special move
                  </dt>
                  <dd className="mt-1 text-sm leading-relaxed text-ink/75">
                    {activeCharacter.special}
                  </dd>
                </div>
              </dl>

              <div className="mt-6">
                <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-ink/65">
                  Mascot stats (not peer reviewed)
                </p>
                <ul className="mt-3 space-y-3">
                  {activeCharacter.stats.map((stat) => {
                    const percentage = Math.min(100, Math.max(0, (stat.value / stat.max) * 100));
                    return (
                      <li key={stat.label}>
                        <div className="flex items-center justify-between gap-4 text-sm">
                          <span className="font-medium">{stat.label}</span>
                          <span className="font-mono text-xs tabular-nums text-ink/60">
                            {stat.display}
                          </span>
                        </div>
                        <div
                          aria-hidden="true"
                          className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/10"
                        >
                          <div
                            className="h-full rounded-full bg-ink"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <DialogClose asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-7 h-12 w-full rounded-full border-2 border-ink bg-paper text-sm font-semibold text-ink hover:bg-ink hover:text-paper"
                >
                  Back to the roster
                </Button>
              </DialogClose>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
