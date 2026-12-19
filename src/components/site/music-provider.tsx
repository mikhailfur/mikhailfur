"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { soundtrack } from "@/lib/site-data";

export const DEFAULT_MUSIC_VOLUME = 0.8;

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_MUSIC_VOLUME;
  }
  return Math.min(1, Math.max(0, value));
}

type MusicContextValue = {
  audioRef: RefObject<HTMLAudioElement | null>;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  /** Playback volume from 0 to 1. */
  volume: number;
  /** True while the soundtrack is muted with the speaker toggle. */
  muted: boolean;
  play: () => Promise<void>;
  pause: () => void;
  toggle: () => Promise<void>;
  seek: (seconds: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
};

const MusicContext = createContext<MusicContextValue | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  // Start with the known track length so the readout is useful before metadata arrives.
  const [duration, setDuration] = useState(soundtrack.durationSeconds);
  const [volume, setVolumeState] = useState(DEFAULT_MUSIC_VOLUME);
  const [muted, setMuted] = useState(false);
  // Used to restore a sensible level after dragging to zero or unmuting.
  const lastAudibleVolumeRef = useRef(DEFAULT_MUSIC_VOLUME);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    audio.volume = volume;
    audio.muted = muted;
  }, [muted, volume]);

  const setVolume = useCallback((nextVolume: number) => {
    const clamped = clampVolume(nextVolume);
    setVolumeState(clamped);
    setMuted(false);
    if (clamped > 0) {
      lastAudibleVolumeRef.current = clamped;
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (muted) {
      if (volume <= 0) {
        setVolumeState(lastAudibleVolumeRef.current);
      }
      setMuted(false);
      return;
    }

    if (volume <= 0) {
      setVolumeState(lastAudibleVolumeRef.current);
      return;
    }

    setMuted(true);
  }, [muted, volume]);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    try {
      await audio.play();
    } catch {
      // Autoplay policies or a missing output device can reject play().
      // The player stays available so the visitor can start the track by hand.
      setIsPlaying(false);
    }
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const toggle = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    if (audio.paused) {
      await play();
    } else {
      audio.pause();
    }
  }, [play]);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    const safeDuration =
      Number.isFinite(audio.duration) && audio.duration > 0
        ? audio.duration
        : soundtrack.durationSeconds;
    const nextTime = Math.min(Math.max(seconds, 0), safeDuration);
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  }, []);

  const value = useMemo<MusicContextValue>(
    () => ({
      audioRef,
      isPlaying,
      currentTime,
      duration,
      volume,
      muted,
      play,
      pause,
      toggle,
      seek,
      setVolume,
      toggleMute,
    }),
    [
      currentTime,
      duration,
      isPlaying,
      muted,
      pause,
      play,
      seek,
      setVolume,
      toggle,
      toggleMute,
      volume,
    ],
  );

  return (
    <MusicContext.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        src={soundtrack.file}
        loop
        preload="metadata"
        className="hidden"
        data-testid="site-audio"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(event) => {
          const nextTime = event.currentTarget.currentTime;
          if (Number.isFinite(nextTime)) {
            setCurrentTime(nextTime);
          }
        }}
        onLoadedMetadata={(event) => {
          const nextDuration = event.currentTarget.duration;
          if (Number.isFinite(nextDuration) && nextDuration > 1) {
            setDuration(nextDuration);
          }
        }}
        onDurationChange={(event) => {
          const nextDuration = event.currentTarget.duration;
          if (Number.isFinite(nextDuration) && nextDuration > 1) {
            setDuration(nextDuration);
          }
        }}
      />
    </MusicContext.Provider>
  );
}

export function useMusic(): MusicContextValue {
  const context = useContext(MusicContext);
  if (!context) {
    throw new Error("useMusic must be used inside MusicProvider");
  }
  return context;
}
