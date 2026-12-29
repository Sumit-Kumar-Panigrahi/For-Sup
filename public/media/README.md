# Media drop-in guide

All media lives under `public/media/` and is referenced from one place: `src/config/media.ts`.
No component edits are needed to replace a placeholder.

## Already included

| File | Status |
| --- | --- |
| `audio/narration/chapter-01.mp3` … `chapter-07.mp3` | Generated Hindi narration (Edge Neural TTS `hi-IN-MadhurNeural`, rate `-8%`, pitch `-2Hz`) |
| `audio/narration/narration-manifest.json` | Voice settings, paragraph counts, file sizes |
| `audio/birthday/birthday-tune.wav` | Original generated instrumental waltz (37 s) |
| `audio/song/poetry-ambience.wav` | Original generated ambient pad (36 s) |
| `placeholders/*.svg` | 21 original, clearly-labelled placeholder artworks |
| `photos/fireworks/photo.jpg` | The original supplied photograph for the Fireworks Photo Reveal (kept untouched; EXIF orientation is honoured by both the browser and the preprocessor) |
| `fireworks/photo-particles.json` | Offline-sampled particle positions + real RGB colours for the Fireworks Photo Reveal (`npm run media:fireworks`) |

## Drop-in slots (still needed)

| What | Exact path | Notes |
| --- | --- | --- |
| My Song | `public/media/audio/song/my-song.mp3` | Detected automatically. Until then the room shows its waiting state — no substitute track is played. |
| Final personal video | `public/media/videos/personal-message.mp4` | Detected automatically. Until then the cinema player shows the poster placeholder. |
| Story photos (7) | `public/media/photos/story/chapter-01.jpg` … `chapter-07.jpg` | Update `MEDIA.photos.story` in `src/config/media.ts` (or overwrite the placeholder paths). |
| Birthday photographs (4) — supplied | `public/media/photos/birthday/01-childhood.jpg`, `02-garden.jpg`, `03-embroidered.jpg`, `04-cap.jpg` | `MEDIA.photos.birthday` in `src/config/media.ts`; captions and alt text live in `BIRTHDAY.photographs` (`src/content/birthday.ts`). |
| Collection card art (3) | `public/media/photos/dashboard/` | `MEDIA.photos.collection.poetry` / `.song` / `.codextech`. |
| My Song cover | `public/media/photos/song/cover.jpg` | `MEDIA.photos.collection.songCover`; set `isCoverPlaceholder: false` in `src/content/collection.ts`. |
| CodeXTech team photo | `public/media/photos/codextech/team.jpg` | `MEDIA.photos.codextech.team`. The “Placeholder · Team photograph” badge in `CodeXTechMemoriesView.tsx` can be removed once real media is in. |
| CodeXTech archive photos (6 used, 7 SVG placeholders exist) | `public/media/photos/codextech/` | `MEDIA.photos.codextech.memory[]` and the `media` entries in `src/content/codextech.ts`. The gallery shows 6 photographs + 2 video slots = 8 items. |
| CodeXTech video clips (2) | `public/media/videos/codextech/codextech-clip-01.mp4`, `codextech-clip-02.mp4` | `MEDIA.videos.codextech`; set `isPlaceholder: false` on the matching gallery items so the viewer plays the real `<video>`. |

## Replacing placeholder artwork in place

If you would rather not edit `src/config/media.ts`, you can overwrite the SVG files in
`public/media/placeholders/`. Note that the UI badges (e.g. “Placeholder” on photos, “Placeholder art”
on collection cards) are controlled by the `isPlaceholder` flags in `src/content/*.ts` — turn those
off when real media is in place.

## Regenerating assets

```bash
python scripts/generate-placeholders.py   # rebuild all 21 SVG placeholders
python scripts/generate-narration.py      # requires: pip install edge-tts  (re-reads src/content/story.ts)
python scripts/generate-audio.py          # rebuild birthday-tune.wav, poetry-ambience.wav and the 14 interface SFX (numpy only)
python scripts/generate-fireworks-photo.py  # re-sample media/photos/fireworks/photo.jpg into media/fireworks/photo-particles.json (Pillow only; dense 253 × 142 grid, ~36,000 points)
```

The Fireworks night soundscape (rocket whoosh, deep booms, crackle, distant bursts, ambience and formation shimmer) is synthesized at runtime with the Web Audio API in `src/fireworks/fireworksAudio.ts`; no recorded fireworks audio is required or shipped.
