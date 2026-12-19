import type { Page } from "@playwright/test";

/** A deterministic stand-in for the YouTube IFrame Player API used by the home page. */
export type YouTubeMockCall = {
  type: "create" | "play" | "pause" | "mute" | "unMute" | "setVolume" | "destroy";
  index?: number;
  videoId?: string;
  playerVars?: Record<string, number | string>;
  volume?: number;
};

export type YouTubeMockPlayer = {
  index: number;
  videoId: string;
  playerVars: Record<string, number | string>;
  volume: number;
  muted: boolean;
  state: number;
  destroyed: boolean;
  iframeSrc: string;
};

export type YouTubeMockState = {
  ready: boolean;
  calls: YouTubeMockCall[];
  players: YouTubeMockPlayer[];
};

declare global {
  interface Window {
    __ytMock?: YouTubeMockState;
  }
}

const YOUTUBE_MOCK_SCRIPT = String.raw`
(() => {
  const calls = [];
  const players = [];
  const PlayerState = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };

  function createPlayer(element, options) {
    const index = players.length;
    const playerVars = Object.assign({}, options.playerVars || {});
    const record = {
      index,
      videoId: options.videoId,
      playerVars,
      volume: 100,
      muted: false,
      state: PlayerState.UNSTARTED,
      destroyed: false,
      iframeSrc: ""
    };
    players.push(record);
    calls.push({ type: "create", index, videoId: options.videoId, playerVars: Object.assign({}, playerVars) });

    const iframe = document.createElement("iframe");
    iframe.title = "YouTube video player";
    const src = new URL("https://www.youtube.com/embed/" + encodeURIComponent(options.videoId));
    src.searchParams.set("enablejsapi", "1");
    src.searchParams.set("controls", String(playerVars.controls ?? 1));
    src.searchParams.set("autoplay", String(playerVars.autoplay ?? 0));
    iframe.src = src.toString();
    record.iframeSrc = iframe.src;
    if (element && typeof element.replaceWith === "function") {
      element.replaceWith(iframe);
    } else {
      document.body.appendChild(iframe);
    }

    function emitState(next) {
      record.state = next;
      if (!record.destroyed && options.events && typeof options.events.onStateChange === "function") {
        options.events.onStateChange({ target: player, data: next });
      }
    }

    const player = {
      playVideo() {
        calls.push({ type: "play", index });
        if (record.destroyed) return;
        emitState(PlayerState.BUFFERING);
        window.setTimeout(() => {
          if (!record.destroyed && record.state === PlayerState.BUFFERING) {
            emitState(PlayerState.PLAYING);
          }
        }, 15);
      },
      pauseVideo() {
        calls.push({ type: "pause", index });
        if (!record.destroyed) emitState(PlayerState.PAUSED);
      },
      setVolume(value) {
        const clamped = Math.max(0, Math.min(100, Math.round(Number(value))));
        record.volume = clamped;
        calls.push({ type: "setVolume", index, volume: clamped });
      },
      mute() {
        record.muted = true;
        calls.push({ type: "mute", index });
      },
      unMute() {
        record.muted = false;
        calls.push({ type: "unMute", index });
      },
      getVolume() {
        return record.volume;
      },
      isMuted() {
        return record.muted;
      },
      getPlayerState() {
        return record.state;
      },
      getVideoData() {
        return { video_id: options.videoId, author: "Lofi Girl", title: "Lofi Girl (Live)", isLive: true };
      },
      destroy() {
        calls.push({ type: "destroy", index });
        record.destroyed = true;
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }
    };

    window.setTimeout(() => {
      if (record.destroyed) return;
      emitState(PlayerState.CUED);
      if (options.events && typeof options.events.onReady === "function") {
        options.events.onReady({ target: player });
      }
    }, 10);

    return player;
  }

  function Player(element, options) {
    return createPlayer(element, options);
  }

  window.YT = { Player, PlayerState };
  window.__ytMock = { ready: false, calls, players };
  window.setTimeout(() => {
    window.__ytMock.ready = true;
    if (typeof window.onYouTubeIframeAPIReady === "function") {
      window.onYouTubeIframeAPIReady();
    }
  }, 0);
})();
`;

const BLANK_EMBED = "<!doctype html><html><body><video></video></body></html>";

/** Intercepts the external YouTube requests so E2E tests never depend on the network. */
export async function mockYouTubePlayer(page: Page): Promise<void> {
  await page.route(/^https:\/\/www\.youtube\.com\/iframe_api/, (route) =>
    route.fulfill({ status: 200, contentType: "application/javascript", body: YOUTUBE_MOCK_SCRIPT }),
  );
  await page.route(/^https:\/\/www\.youtube\.com\/embed\//, (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: BLANK_EMBED }),
  );
}

export async function readYouTubeMock(page: Page): Promise<YouTubeMockState> {
  return page.evaluate(() => {
    const mock = window.__ytMock;
    if (!mock) {
      throw new Error("The YouTube IFrame API mock is not installed.");
    }
    return mock;
  });
}
