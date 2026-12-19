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
} from "react";
import { soundtrack } from "@/lib/site-data";
import {
  loadYouTubeIframeApi,
  YOUTUBE_PLAYER_STATE,
  type YouTubePlayer,
} from "@/lib/youtube";

export const DEFAULT_MUSIC_VOLUME = 0.8;

export type MusicStatus = "loading" | "ready" | "error";

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_MUSIC_VOLUME;
  }
  return Math.min(1, Math.max(0, value));
}

function toVolumePercent(value: number): number {
  return Math.round(clampVolume(value) * 100);
}

function applyPlayerVolume(player: YouTubePlayer, volume: number, muted: boolean): void {
  player.setVolume(toVolumePercent(volume));
  if (muted) {
    player.mute();
  } else {
    player.unMute();
  }
}

type MusicContextValue = {
  /** True while the live stream is playing or buffering after a play request. */
  isPlaying: boolean;
  status: MusicStatus;
  /** Playback volume from 0 to 1. */
  volume: number;
  /** True while the live stream is muted with the speaker toggle. */
  muted: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
};

const MusicContext = createContext<MusicContextValue | null>(null);

const PLAYER_VARS = {
  autoplay: 0,
  controls: 0,
  disablekb: 1,
  fs: 0,
  playsinline: 1,
  rel: 0,
  iv_load_policy: 3,
} as const;

export function MusicProvider({ children }: { children: ReactNode }) {
  const playerHostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const playerReadyRef = useRef(false);
  const wantsPlayRef = useRef(false);
  const [status, setStatus] = useState<MusicStatus>("loading");
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolumeState] = useState(DEFAULT_MUSIC_VOLUME);
  const [muted, setMuted] = useState(false);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(muted);
  // Used to restore a sensible level after dragging to zero or unmuting.
  const lastAudibleVolumeRef = useRef(DEFAULT_MUSIC_VOLUME);

  const handleStateChange = useCallback((nextState: number) => {
    if (nextState === YOUTUBE_PLAYER_STATE.PLAYING) {
      wantsPlayRef.current = true;
      setIsPlaying(true);
      return;
    }

    if (nextState === YOUTUBE_PLAYER_STATE.BUFFERING) {
      if (wantsPlayRef.current) {
        setIsPlaying(true);
      }
      return;
    }

    if (
      nextState === YOUTUBE_PLAYER_STATE.PAUSED ||
      nextState === YOUTUBE_PLAYER_STATE.ENDED
    ) {
      wantsPlayRef.current = false;
      setIsPlaying(false);
      return;
    }

    // UNSTARTED and CUED are the idle states before the visitor enters or resumes.
    if (!wantsPlayRef.current) {
      setIsPlaying(false);
    }
  }, []);

  useEffect(() => {
    const container = playerHostRef.current;
    if (!container) {
      return;
    }

    let active = true;
    let player: YouTubePlayer | null = null;
    const host = document.createElement("div");
    container.replaceChildren(host);

    loadYouTubeIframeApi()
      .then((youtube) => {
        if (!active) {
          return;
        }

        player = new youtube.Player(host, {
          width: "200",
          height: "120",
          videoId: soundtrack.youtubeId,
          playerVars: { ...PLAYER_VARS },
          events: {
            onReady: (event) => {
              if (!active) {
                return;
              }
              player = event.target;
              playerRef.current = event.target;
              playerReadyRef.current = true;
              setStatus("ready");
              applyPlayerVolume(event.target, volumeRef.current, mutedRef.current);

              // The hidden iframe is audio only; keep it out of the tab order and accessibility tree.
              const iframe = container.querySelector("iframe");
              if (iframe) {
                iframe.tabIndex = -1;
                iframe.setAttribute("aria-hidden", "true");
              }

              if (wantsPlayRef.current) {
                event.target.playVideo();
              }
            },
            onStateChange: (event) => {
              if (active) {
                handleStateChange(event.data);
              }
            },
            onError: () => {
              if (!active) {
                return;
              }
              playerReadyRef.current = false;
              wantsPlayRef.current = false;
              setIsPlaying(false);
              setStatus("error");
            },
          },
        });
        playerRef.current = player;
      })
      .catch(() => {
        if (active) {
          playerReadyRef.current = false;
          setStatus("error");
        }
      });

    return () => {
      active = false;
      playerRef.current = null;
      playerReadyRef.current = false;
      // Keep wantsPlayRef so a restored client-side navigation recreates the player
      // and resumes the live stream if it was playing before the page was hidden.
      try {
        player?.destroy();
      } catch {
        // The iframe may already be gone during a client-side route change.
      }
      container.replaceChildren();
    };
  }, [handleStateChange]);

  useEffect(() => {
    volumeRef.current = volume;
    mutedRef.current = muted;

    const player = playerRef.current;
    if (player && playerReadyRef.current) {
      applyPlayerVolume(player, volume, muted);
    }
  }, [muted, volume]);

  const setVolume = useCallback((nextVolume: number) => {
    const clamped = clampVolume(nextVolume);
    volumeRef.current = clamped;
    mutedRef.current = false;
    setVolumeState(clamped);
    setMuted(false);
    if (clamped > 0) {
      lastAudibleVolumeRef.current = clamped;
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (mutedRef.current) {
      if (volumeRef.current <= 0) {
        const restored = lastAudibleVolumeRef.current;
        volumeRef.current = restored;
        setVolumeState(restored);
      }
      mutedRef.current = false;
      setMuted(false);
      return;
    }

    if (volumeRef.current <= 0) {
      const restored = lastAudibleVolumeRef.current;
      volumeRef.current = restored;
      setVolumeState(restored);
      return;
    }

    mutedRef.current = true;
    setMuted(true);
  }, []);

  const play = useCallback(() => {
    wantsPlayRef.current = true;
    const player = playerRef.current;
    if (!player || !playerReadyRef.current) {
      return;
    }
    applyPlayerVolume(player, volumeRef.current, mutedRef.current);
    player.playVideo();
  }, []);

  const pause = useCallback(() => {
    wantsPlayRef.current = false;
    setIsPlaying(false);
    const player = playerRef.current;
    if (player && playerReadyRef.current) {
      player.pauseVideo();
    }
  }, []);

  const toggle = useCallback(() => {
    if (wantsPlayRef.current) {
      pause();
    } else {
      play();
    }
  }, [pause, play]);

  const value = useMemo<MusicContextValue>(
    () => ({
      isPlaying,
      status,
      volume,
      muted,
      play,
      pause,
      toggle,
      setVolume,
      toggleMute,
    }),
    [isPlaying, muted, pause, play, setVolume, status, toggle, toggleMute, volume],
  );

  return (
    <MusicContext.Provider value={value}>
      {children}
      <div
        ref={playerHostRef}
        aria-hidden="true"
        inert
        data-testid="youtube-player-host"
        className="pointer-events-none fixed left-[-9999px] top-0 h-[120px] w-[200px] overflow-hidden opacity-0"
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
