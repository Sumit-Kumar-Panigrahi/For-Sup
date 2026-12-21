const BASE = import.meta.env.BASE_URL || '/';

/**
 * Resolve a path inside /public against Vite's base URL.
 * Default base (`/`) → `/media/...`
 * Relative base (`./`) → `./media/...`
 */
export function mediaPath(path: string): string {
  const clean = path.replace(/^\/+/, '');
  return `${BASE.replace(/\/+$/, '')}/${clean}`;
}
