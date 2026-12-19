import Image from "next/image";
import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import { profile, socials, soundtrack } from "@/lib/site-data";
import { CopyHandleButton } from "./copy-handle-button";
import { LocalTime } from "./local-time";
import { SocialIcon } from "./social-icon";

export function LinksSection() {
  return (
    <section
      id="links"
      aria-labelledby="links-title"
      className="section-dark relative overflow-hidden bg-ink text-paper"
    >
      <div
        aria-hidden="true"
        className="speed-lines pointer-events-none absolute -left-24 bottom-0 h-80 w-[28rem] rotate-12 text-paper/[0.06]"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-4 py-20 sm:px-6 sm:py-24 lg:px-10 lg:py-32">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2
            id="links-title"
            className="font-display text-[clamp(3.6rem,8.4vw,8.75rem)] uppercase leading-[0.82]"
          >
            <span className="block">Find me</span>
            <span className="text-stroke-paper block">online</span>
          </h2>
          <p className="max-w-[37ch] text-base leading-relaxed text-paper/65 sm:text-lg lg:pb-2">
            Four places I actually check. No contact form, no newsletter, no captcha. Every link
            opens in a new tab.
          </p>
        </div>

        <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-8">
          <ul aria-label="Social links" className="lg:col-span-8">
            {socials.map((social) => (
              <li key={social.id} className="border-t border-white/15 last:border-b">
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`social-link-${social.id}`}
                  className="group -mx-2 flex items-center gap-3 rounded-[1.5rem] px-3 py-5 transition-colors duration-200 hover:bg-paper hover:text-ink focus-visible:bg-paper focus-visible:text-ink sm:-mx-4 sm:gap-5 sm:px-5 sm:py-7"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl border-2 border-current transition-transform duration-300 group-hover:-rotate-6 sm:size-14">
                    <SocialIcon id={social.id} className="size-5 sm:size-6" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-display text-[1.65rem] uppercase leading-[0.9] sm:text-[2.6rem] lg:text-[2.85rem] xl:text-[3.15rem]">
                      {social.label}
                    </span>
                    <span className="mt-1.5 flex flex-col gap-1 sm:mt-2 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-3">
                      <span className="font-mono text-[11px] font-medium tracking-[0.04em] opacity-60">
                        {social.handle}
                      </span>
                      <span className="text-[13px] leading-snug opacity-65">
                        {social.description}
                      </span>
                    </span>
                  </span>

                  <span
                    aria-hidden="true"
                    className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-current sm:size-12"
                  >
                    <ArrowUpRight className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>

          <aside aria-label="Calling card" className="lg:col-span-4">
            <div className="relative overflow-hidden rounded-[2rem] border-2 border-white/20 bg-ink-soft p-6 sm:p-7 lg:sticky lg:top-28">
              <div
                aria-hidden="true"
                className="halftone pointer-events-none absolute -right-10 -top-10 size-40 rounded-full text-paper/10"
              />

              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <Image
                    src="/avatar-still.webp"
                    alt="Mikhail's manga avatar"
                    width={72}
                    height={72}
                    className="size-[4.5rem] rounded-full border-2 border-paper object-cover"
                  />
                  <span className="rounded-full border border-white/20 px-3 py-1.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.15em] text-paper/60">
                    Calling card
                  </span>
                </div>
                <p className="mt-4 break-words font-display text-[clamp(2.5rem,3.4vw,3.25rem)] uppercase leading-none">
                  @{profile.handle}
                </p>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/60">
                  Mikhail / developer
                </p>
              </div>

              <p className="relative mt-5 text-sm leading-relaxed text-paper/65">
                Different handles across the internet, same developer behind all four. Based in
                Incheon, South Korea.
              </p>

              <dl className="relative mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    Based in
                  </dt>
                  <dd className="font-medium text-paper/85">Incheon, KR</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">
                    <Clock className="size-3.5" aria-hidden="true" />
                    Local time
                  </dt>
                  <dd className="font-medium tabular-nums text-paper/85">
                    <LocalTime /> <span className="text-paper/60">/ UTC+9</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60">
                    Soundtrack
                  </dt>
                  <dd className="max-w-[17ch] truncate text-right font-medium text-paper/85">
                    {soundtrack.title}
                  </dd>
                </div>
              </dl>

              <div className="relative mt-6">
                <CopyHandleButton handle={profile.handle} />
              </div>
              <p className="relative mt-3 text-center font-mono text-[9.5px] uppercase tracking-[0.14em] text-paper/60">
                No forms. No newsletters. Just a handle.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
