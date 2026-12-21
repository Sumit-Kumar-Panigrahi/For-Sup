/** Feature-detect WebGL support without keeping the probe canvas around. */
export function supportsWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const context =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    if (!context) return false;
    // Release the probe context promptly so it does not count against the
    // browser's limited number of live WebGL contexts.
    if ('getExtension' in context && typeof context.getExtension === 'function') {
      const lose = context.getExtension('WEBGL_lose_context') as { loseContext?: () => void } | null;
      lose?.loseContext?.();
    }
    return true;
  } catch {
    return false;
  }
}
