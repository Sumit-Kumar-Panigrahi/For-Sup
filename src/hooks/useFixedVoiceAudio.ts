import { useCallback, useEffect, useRef, useState } from 'react';
import { pauseOthers, registerMedia, unregisterMedia } from '../lib/audioBus';
import { clamp } from '../lib/format';
import { stopSfx } from '../lib/sfx';

export interface VoiceAudioState {
  isPlaying: boolean;
  isMuted: boolean;
  isLoaded: boolean;
  isLoading: boolean;
  isMissing: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  progress: number;
  play: () => Promise<void>;
  pause: () => void;
  replay: () => Promise<void>;
  toggle: () => Promise<void>;
  toggleMute: () => void;
  setVolume: (next: number) => void;
  seek: (ratio: number) => void;
  reset: () => void;
  retry: () => void;
}

export interface FixedVoiceAudioOptions {
  /** Loop the track (used for background music / ambience). */
  loop?: boolean;
  /** Initial volume between 0 and 1. */
  volume?: number;
}

const AUTO_RETRY_LIMIT = 2;
const AUTO_RETRY_DELAY_MS = 350;

/**
 * Append a small retry key so a transient network error or a cached failed
 * response (e.g. an aborted request) is not reused by the browser's media
 * cache when reloading the same file.
 */
function withRetryKey(source: string, key: string): string {
  if (source.startsWith('blob:') || source.startsWith('data:')) return source;
  const separator = source.includes('?') ? '&' : '?';
  return `${source}${separator}playbackRetry=${key}`;
}

/**
 * Fixed-source audio hook.
 *
 * Plays a single pre-recorded file (no SpeechSynthesis, no voice switching).
 * A fresh HTMLAudioElement is created whenever `src` changes, so two tracks
 * can never share an element. Every element registers with the global audio
 * bus and calls `pauseOthers()` before playing, so narration, birthday music,
 * ambience, the personal song and video can never overlap.
 */
export function useFixedVoiceAudio(
  src: string | null,
  options: FixedVoiceAudioOptions = {}
): VoiceAudioState {
  const loop = options.loop ?? false;
  const initialVolume = clamp(options.volume ?? 0.85, 0, 1);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolumeState] = useState(initialVolume);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(Boolean(src));
  const [isMissing, setIsMissing] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [reloadToken, setReloadToken] = useState(0);

  // Keep the latest preferences available when an element is (re)created
  // without making them dependencies of the creation effect.
  const loopRef = useRef(loop);
  const volumeRef = useRef(volume);
  const mutedRef = useRef(isMuted);
  loopRef.current = loop;
  volumeRef.current = volume;
  mutedRef.current = isMuted;

  useEffect(() => {
    setIsPlaying(false);
    setIsLoaded(false);
    setIsLoading(Boolean(src));
    setIsMissing(false);
    setCurrentTime(0);
    setDuration(0);

    if (!src) {
      setIsLoading(false);
      setIsMissing(true);
      audioRef.current = null;
      return;
    }

    const audio = new Audio();
    audio.preload = 'metadata';
    audio.loop = loopRef.current;
    audio.volume = volumeRef.current;
    audio.muted = mutedRef.current;
    // A manual "Try again" (reloadToken) also bypasses any cached failure.
    audio.src = reloadToken > 0 ? withRetryKey(src, `manual-${reloadToken}`) : src;
    audioRef.current = audio;
    registerMedia(audio);

    let automaticRetries = 0;
    let retryTimer: number | undefined;

    const handleLoadedMetadata = () => {
      setIsLoaded(true);
      setIsLoading(false);
      setIsMissing(false);
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const handleCanPlay = () => {
      setIsLoaded(true);
      setIsLoading(false);
      setIsMissing(false);
    };
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      if (!audio.loop) setCurrentTime(audio.duration || 0);
    };
    const handleError = () => {
      // Recover from a transient network failure, an aborted range request or
      // a poisoned cache entry before reporting the narration as unavailable.
      if (automaticRetries < AUTO_RETRY_LIMIT) {
        automaticRetries += 1;
        setIsLoaded(false);
        setIsLoading(true);
        setIsMissing(false);
        setIsPlaying(false);
        setDuration(0);
        retryTimer = window.setTimeout(() => {
          retryTimer = undefined;
          audio.src = withRetryKey(src, `auto-${automaticRetries}`);
          audio.load();
        }, AUTO_RETRY_DELAY_MS * automaticRetries);
        return;
      }
      setIsMissing(true);
      setIsLoaded(false);
      setIsLoading(false);
      setIsPlaying(false);
      setDuration(0);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    if (audio.readyState >= 1) handleLoadedMetadata();

    return () => {
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      unregisterMedia(audio);
      if (audioRef.current === audio) audioRef.current = null;
    };
  }, [src, reloadToken]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || isMissing) return;
    // Narration / song / ambience always wins over the Fireworks → Story bloom.
    stopSfx('fireworksToStory');
    pauseOthers(audio);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [isMissing]);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setIsPlaying(false);
  }, []);

  const replay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || isMissing) return;
    stopSfx('fireworksToStory');
    pauseOthers(audio);
    try {
      audio.currentTime = 0;
    } catch {
      // Some browsers reject seeking before metadata is ready; play() starts at 0.
    }
    setCurrentTime(0);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  }, [isMissing]);

  const toggle = useCallback(async () => {
    if (isPlaying) pause();
    else await play();
  }, [isPlaying, pause, play]);

  const toggleMute = useCallback(() => {
    setIsMuted((previous) => !previous);
  }, []);

  const setVolume = useCallback((next: number) => {
    const clamped = clamp(next, 0, 1);
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
  }, []);

  const seek = useCallback((ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const nextTime = clamp(ratio, 0, 1) * audio.duration;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  }, []);

  const reset = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    try {
      audio.currentTime = 0;
    } catch {
      // Ignore seek errors that occur before metadata is available.
    }
    setCurrentTime(0);
    setIsPlaying(false);
  }, []);

  const retry = useCallback(() => setReloadToken((token) => token + 1), []);

  const progress = duration > 0 ? clamp(currentTime / duration, 0, 1) : 0;

  return {
    isPlaying,
    isMuted,
    isLoaded,
    isLoading,
    isMissing,
    volume,
    currentTime,
    duration,
    progress,
    play,
    pause,
    replay,
    toggle,
    toggleMute,
    setVolume,
    seek,
    reset,
    retry,
  };
}
