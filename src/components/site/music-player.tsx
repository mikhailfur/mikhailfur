"use client";

import type { CSSProperties } from "react";
import { Pause, Play, Volume1, Volume2, VolumeX } from "lucide-react";
import { formatTime } from "@/lib/format";
import { soundtrack } from "@/lib/site-data";
import { cn } from "@/lib/utils";
import { Equalizer } from "./equalizer";
import { useMusic } from "./music-provider";

/** Small persistent soundtrack controller docked to the bottom of the viewport. */
export function MusicPlayer() {
  const { isPlaying, currentTime, duration, volume, muted, toggle, seek, setVolume, toggleMute } =
    useMusic();
  const progress = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const volumePercent = Math.round(Math.min(1, Math.max(0, volume)) * 100);
  const isSilent = muted || volume <= 0;
  const VolumeIcon = isSilent ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <aside
      aria-label="Music player"
      data-testid="music-player"
      className="fixed inset-x-3 bottom-3 z-40 mx-auto sm:inset-x-auto sm:bottom-5 sm:right-5 sm:mx-0 sm:w-[400px]"
    >
      <div className="flex items-center gap-3 rounded-[1.6rem] border border-white/20 bg-ink px-2.5 py-2.5 text-paper shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9)] sm:rounded-full sm:pr-4">
        <button
          type="button"
          onClick={() => void toggle()}
          aria-label={isPlaying ? "Pause music" : "Play music"}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-paper text-ink transition-colors hover:bg-ash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
        >
          {isPlaying ? (
            <Pause className="size-4 fill-current" strokeWidth={0} aria-hidden="true" />
          ) : (
            <Play className="ml-0.5 size-4 fill-current" strokeWidth={0} aria-hidden="true" />
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <p className="truncate font-display text-[15px] uppercase leading-none tracking-[0.04em]">
              {soundtrack.title}
            </p>
            <span className="shrink-0 font-mono text-[10px] tabular-nums text-paper/60">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2.5">
            <Equalizer playing={isPlaying} className="text-paper" />
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 0.1}
              step={0.1}
              value={duration > 0 ? Math.min(currentTime, duration) : 0}
              disabled={duration <= 0}
              onChange={(event) => seek(Number(event.target.value))}
              aria-label="Seek track"
              aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
              data-testid="music-seek"
              className={cn("music-range min-w-0 flex-1", duration <= 0 && "opacity-60")}
              style={{ "--progress": `${progress}%` } as CSSProperties}
            />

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
