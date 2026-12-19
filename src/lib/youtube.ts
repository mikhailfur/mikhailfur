export const YOUTUBE_IFRAME_API_URL = "https://www.youtube.com/iframe_api";

export const YOUTUBE_PLAYER_STATE = {
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
} as const;

export type YouTubePlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
};

export type YouTubePlayerEvent = {
  target: YouTubePlayer;
  data: number;
};

export type YouTubePlayerOptions = {
  width?: string | number;
  height?: string | number;
  videoId: string;
  playerVars?: Record<string, number | string>;
  events?: {
    onReady?: (event: YouTubePlayerEvent) => void;
    onStateChange?: (event: YouTubePlayerEvent) => void;
    onError?: (event: YouTubePlayerEvent) => void;
  };
};

export type YouTubePlayerConstructor = new (
  element: HTMLElement | string,
  options: YouTubePlayerOptions,
) => YouTubePlayer;

export type YouTubeApi = {
  Player: YouTubePlayerConstructor;
};

type YouTubeWindow = Window & {
  YT?: YouTubeApi;
  onYouTubeIframeAPIReady?: () => void;
};

let apiPromise: Promise<YouTubeApi> | null = null;

/**
 * Loads the official YouTube IFrame Player API once per browser session and
 * resolves with `window.YT`. A failed script load clears the cached promise so
 * a later mount can retry.
 */
export function loadYouTubeIframeApi(): Promise<YouTubeApi> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("The YouTube IFrame API requires a browser environment."));
  }

  const ytWindow = window as YouTubeWindow;
  if (ytWindow.YT?.Player) {
    return Promise.resolve(ytWindow.YT);
  }
  if (apiPromise) {
    return apiPromise;
  }

  apiPromise = new Promise<YouTubeApi>((resolve, reject) => {
    const handleReady = () => {
      if (ytWindow.YT?.Player) {
        resolve(ytWindow.YT);
        return;
      }
      apiPromise = null;
      reject(new Error("The YouTube IFrame API did not initialize."));
    };

    ytWindow.onYouTubeIframeAPIReady = handleReady;

    const script = document.createElement("script");
    script.src = YOUTUBE_IFRAME_API_URL;
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      if (ytWindow.onYouTubeIframeAPIReady === handleReady) {
        delete ytWindow.onYouTubeIframeAPIReady;
      }
      reject(new Error("Could not load the YouTube IFrame API."));
    };
    document.head.appendChild(script);
  });

  return apiPromise;
}
