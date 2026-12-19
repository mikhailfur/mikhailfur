"use client";

import type { CSSProperties } from "react";
import { ExternalLink, Pause, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import { soundtrack } from "@/lib/site-data";
import { cn } from "@/lib/utils";
import { Equalizer } from "./equalizer";
import { useMusic } from "./music-provider";

/** Compact controller for the 24/7 Lofi Girl live stream, docked to the viewport. */
export function MusicPlayer() {
  const { isPlaying, status, volume, muted, toggle, setVolume, toggleMute } = useMusic();
  const volumePercent = Math.round(Math.min(1, Math.max(0, volume)) * 100);
  const isSilent = muted || volume <= 0;
  const isOffline = status === "error";
  const VolumeIcon = isSilent ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <aside
      aria-label="Music player"
      data-testid="music-player"
      data-status={status}
      className="fixed inset-x-3 bottom-3 z-40 mx-auto sm:inset-x-auto sm:bottom-5 sm:right-5 sm:mx-0 sm:w-[400px]"
    >
      <div className="flex items-center gap-3 rounded-[1.6rem] border border-white/20 bg-ink px-2.5 py-2.5 text-paper shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9)] sm:rounded-full sm:pr-4">
        <button
          type="button"
          onClick={toggle}
          disabled={isOffline}
          aria-label={
            isOffline ? "Live stream offline" : isPlaying ? "Pause music" : "Play music"
          }
          data-testid="music-toggle"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-paper text-ink transition-colors hover:bg-ash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPlaying ? (
            <Pause className="size-4 fill-current" strokeWidth={0} aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 size-4 fill-current" strokeWidth={0} aria-hidden="true" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-display text-[15px] uppercase leading-none tracking-[0.04em]">
              {soundtrack.title}
            </p>
            <a
              href={soundtrack.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${soundtrack.title} on YouTube`}
              title="Open on YouTube"
              data-testid="music-youtube-link"
              className="grid size-7 shrink-0 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-2 flex items-center gap-2.5">
            <Equalizer playing={isPlaying && !isOffline} className="text-paper" />
            <span
              data-testid="music-live-status"
              className="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.14em] text-paper/60"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 shrink-0 rounded-full bg-paper",
                  isOffline ? "bg-paper/40" : "pulse-dot",
                )}
              />
              <span className="truncate">{isOffline ? "Offline" : "Live 24/7"}</span>
            </span>

            <span aria-hidden="true" className="h-4 w-px shrink-0 bg-white/15" />

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isSilent ? "Unmute music" : "Mute music"}
              data-testid="music-mute"
              data-muted={isSilent}
              className="grid size-8 shrink-0 place-items-center rounded-full text-paper/75 transition-colors hover:bg-paper hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
            >
              <VolumeIcon className="size-4" aria-hidden="true" />
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={volumePercent}
              onChange={(event) => setVolume(Number(event.target.value) / 100)}
              aria-label="Music volume"
              aria-valuetext={`${volumePercent}%${isSilent ? ", muted" : ""}`}
              data-testid="music-volume"
              className={cn("music-range w-16 shrink-0 sm:w-20", isSilent && "opacity-60")}
              style={{ "--progress": `${volumePercent}%` } as CSSProperties}
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
