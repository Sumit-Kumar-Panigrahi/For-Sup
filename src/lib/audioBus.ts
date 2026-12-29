/**
 * Global media coordinator.
 *
 * Every <audio> element created by `useFixedVoiceAudio` and every <video>
 * element in the video players registers here while mounted. Before a media
 * element starts playing it calls `pauseOthers(element)`, which guarantees
 * that narration, songs, ambience, birthday music and video never overlap.
 */

const registry = new Set<HTMLMediaElement>();

export function registerMedia(element: HTMLMediaElement): void {
  registry.add(element);
}

export function unregisterMedia(element: HTMLMediaElement): void {
  registry.delete(element);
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
