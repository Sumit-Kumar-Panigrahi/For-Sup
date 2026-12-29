/**
 * Global media coordinator.
 *
 * Every <audio> element created by `useFixedVoiceAudio` and every <video>
 * element in the video players registers here while mounted. Before a media
 * element starts playing it calls `pauseOthers(element)`, which guarantees
 * that narration, songs, ambience, birthday music and video never overlap.
 */

import { stopSfx } from './sfx';

const registry = new Set<HTMLMediaElement>();
const preemptionHandlers = new WeakMap<HTMLMediaElement, () => void>();

export function registerMedia(element: HTMLMediaElement): void {
  if (!registry.has(element)) {
    // Real media (narration, songs, ambience, video) always takes priority
    // over the lingering Fireworks → Story bloom: stop the cue the instant
    // playback starts so the two never overlap.
    const handlePlay = () => stopSfx('fireworksToStory');
    element.addEventListener('play', handlePlay);
    preemptionHandlers.set(element, handlePlay);
  }
  registry.add(element);
}

export function unregisterMedia(element: HTMLMediaElement): void {
  registry.delete(element);
  const handlePlay = preemptionHandlers.get(element);
  if (handlePlay) {
    element.removeEventListener('play', handlePlay);
    preemptionHandlers.delete(element);
  }
}

export function pauseOthers(element: HTMLMediaElement): void {
  registry.forEach((media) => {
    if (media !== element && !media.paused) media.pause();
  });
}

export function pauseAllMedia(except?: HTMLMediaElement | null): void {
  registry.forEach((media) => {
    if (media !== except && !media.paused) media.pause();
  });
}
