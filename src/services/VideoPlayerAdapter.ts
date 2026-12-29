/**
 * Unified video playback provider adapter for Scene Typing:
 * - `youtube`: Official YouTube IFrame Player API with 75 ms polling, auto-pause at `end`,
 *   captions disabled where API allows, and clear error mapping for removed/private/embed-blocked videos.
 * - `html5`: Direct self-hosted MP4/WebM `<video>` adapter (swap-ready when hosting clips later).
 * - `speech`: Original Hilo Practice audio via SpeechService / browser speechSynthesis.
 */

export type VideoPlayerErrorKind =
  | 'invalid_id'
  | 'html5_error'
  | 'not_found'
  | 'embed_disabled'
  | 'network'
  | 'autoplay_blocked';

export interface YouTubePlayerLike {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead?: boolean): void;
  getCurrentTime(): number;
  setPlaybackRate(rate: number): void;
  getPlayerState(): number;
  destroy(): void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
            onStateChange?: (e: { data: number }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YouTubePlayerLike;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytLoadPromise: Promise<boolean> | null = null;

export function loadYouTubeIframeApi(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.YT?.Player) return Promise.resolve(true);
  if (ytLoadPromise) return ytLoadPromise;

  ytLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[data-yt-iframe-api="1"]');
    const finish = (ok: boolean) => {
      if (!ok) ytLoadPromise = null;
      resolve(ok);
    };
    const timeout = window.setTimeout(() => finish(Boolean(window.YT?.Player)), 9000);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      window.clearTimeout(timeout);
      prev?.();
      finish(Boolean(window.YT?.Player));
    };
    if (!existing) {
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.setAttribute('data-yt-iframe-api', '1');
      s.onerror = () => {
        window.clearTimeout(timeout);
        s.remove();
        finish(false);
      };
      document.head.appendChild(s);
    }
  });
  return ytLoadPromise;
}

export function mapYouTubeError(code: number): { kind: VideoPlayerErrorKind; message: string } {
  switch (code) {
    case 2:
      return { kind: 'invalid_id', message: 'This YouTube video ID looks invalid. Ask an admin to update it in the Level Editor.' };
    case 5:
      return { kind: 'html5_error', message: 'Your browser could not decode this video clip. Try refreshing or switching browser.' };
    case 100:
      return { kind: 'not_found', message: 'This video was removed or set to private on YouTube.' };
    case 101:
    case 150:
      return { kind: 'embed_disabled', message: 'The video owner disabled embedding on other sites. An admin can replace this clip or upload a self-hosted MP4.' };
    default:
      return { kind: 'network', message: 'Could not load the video player right now. Check your connection and retry.' };
  }
}
