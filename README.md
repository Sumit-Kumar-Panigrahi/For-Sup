# For Sup — A Cinematic Birthday Experience

A premium, cinematic 3D birthday website built from scratch for **Supriya (“Sup”)**.

The journey runs through the opening, the 3D garden, the Fireworks Photo Reveal and then the story stages:

1. **Opening** — a cinematic “For Sup” title card with drifting gold dust and an orbiting gold keepsake rendered with React Three Fiber (lazy-loaded, with a CSS fallback).
2. **The Garden** — the pre-warmed full-screen 3D garden with its colour-restoration sequence, nature ambience and *Kiss the Rain* music. **Continue** crossfades from the garden into…
3. **Fireworks Photo Reveal** (between Garden and Story; intentionally not in the navigation dock) — a moonlit midnight-blue sky with twinkling stars, haze and clouds; physics-driven golden / champagne / warm-white / dusty-rose chrysanthemums, willows, peonies and rings launch from the bottom of the frame, then three climax shells burst into ~36,000 GPU particles sampled from the original supplied photograph (a dense 253 × 142 grid, so every quality tier renders the complete photograph with no gaps or cracks) and assemble it pixel-for-pixel (aspect ratio, colours and facial details preserved), framed by a warm golden halo and border sparkles. A **Continue** button appears only after the reveal completes and fades into the existing Story, underscored by one soft original transition bloom. The night soundscape is synthesized live with the Web Audio API (no recorded fireworks are shipped — see *Fireworks audio* below).
4. **The Story** — seven Hindi chapters, word-for-word as approved, each with its own pre-recorded narration (`hi-IN-MadhurNeural`), a floating photo frame and chapter navigation.
5. **Happy Birthday** — `18 JANUARY 2007`, `HAPPY BIRTHDAY`, `SUP`, the birthday wish, a real interactive 3D three-tier cake with seven candles (blow out / relight), four camera views, replay and confetti. The birthday tune starts by itself as the page opens (after the Chapter 7 → Next transition, or from the nav), loops for as long as you stay, and has only a small Mute toggle + volume slider — no manual Play button. If the browser blocks autoplay, one small “Start music” control appears.
6. **The Collection** — exactly three keepsakes: **Poetry** (language switch, previous/next, line-by-line mode, optional ambience), **My Song** (polished waiting state until the original track is supplied), **CodeXTech Memories** (confirmed facts, a five-entry expandable timeline, an eight-slot gallery — six photographs and two video slots — and a full-screen viewer with focus trap).
7. **A Personal Message** — a custom cinema player for the final video, with play/pause, seek, volume, mute, replay, fullscreen and keyboard shortcuts. Shows a poster placeholder until the video is supplied.
8. **Closing** — a minimal “Happy Birthday, Sup.” screen with replay.

No file, image, audio or text asset was copied from any other project folder. All placeholders are original SVGs generated for this site, the narration MP3s were freshly generated from the story text, the two instrumental audio beds and all fourteen interface sound effects were synthesized locally (band-limited noise + sine bells, no samples, no downloads).

---

## Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 19, TypeScript (strict, no `any`), Vite 6 |
| Styling | Tailwind CSS v4 (`@theme` tokens in `src/styles/index.css`) |
| 3D | Three.js, React Three Fiber 9, Drei 10 (`OrbitControls`, `ContactShadows`, `Sparkles`) |
| Motion | Framer Motion 12 (stage + panel transitions, stagger) and GSAP 3 (closing glow, code-split) |
| Icons | Lucide React |
| Audio | Native `HTMLAudioElement` / `<video>` through one central audio bus (`src/lib/audioBus.ts`), a single-channel SFX manager (`src/lib/sfx.ts`) and a shared birthday-tune controller (`src/lib/birthdayMusic.ts`) — no `SpeechSynthesis` anywhere |

---

## Project structure

```
SP PROJECT/
├── index.html                     # Shell, fonts (Cormorant Garamond, Inter, Noto Serif Devanagari)
├── package.json
├── vite.config.ts                 # base './', vendor chunks, lazy 3D
├── tsconfig.json                  # strict TypeScript
├── public/
│   ├── favicon.svg
│   └── media/
│       ├── placeholders/          # 21 original SVG placeholders (story, birthday, cards, archive, poster)
│       ├── photos/fireworks/      # photo.jpg — original supplied photograph (EXIF-upright 1599 × 899)
│       ├── fireworks/             # photo-particles.json — offline-sampled particle data (~36,000 points)
│       └── audio/
│           ├── narration/         # chapter-01..07.mp3 + narration-manifest.json
│           ├── birthday/          # birthday-tune.wav (original generated waltz)
│           ├── sfx/               # 14 original generated interface sound effects (.wav)
│           └── song/              # poetry-ambience.wav (original generated pad)
│                                  # my-song.mp3 is intentionally absent until supplied
├── scripts/
│   ├── generate-placeholders.py   # rebuilds the SVG placeholders
│   ├── generate-narration.py      # edge-tts hi-IN-MadhurNeural, rate -8%, pitch -2Hz
│   ├── generate-audio.py          # synthesizes the birthday tune, poetry ambience and 14 SFX
│   └── generate-fireworks-photo.py # samples photo.jpg into particle positions + RGB colours (Pillow)
└── src/
    ├── main.tsx                   # React entry
    ├── App.tsx                    # Stage shell: hash routing, Garden→Fireworks hold, fireworks audio lifecycle
    ├── styles/index.css           # Tailwind v4 tokens, components, animations, reduced-motion rules
    ├── config/media.ts            # Single media manifest (every path in one place)
    ├── lib/
    │   ├── audioBus.ts            # Only one media element plays at a time
    │   ├── sfx.ts                 # Single-channel interface sounds: priority, cooldown, click feedback
    │   ├── birthdayMusic.ts       # Shared birthday-tune controller: autoplay, loop, mute, volume, blocked/missing states
    │   ├── media.ts               # BASE_URL-aware mediaPath()
    │   ├── webgl.ts               # WebGL feature detection
    │   └── format.ts              # formatTime, clamp, cx
    ├── content/
    │   ├── site.ts                # Stages, titles, hash helpers
    │   ├── story.ts               # Approved 7-chapter Hindi story (unmodified)
    │   ├── birthday.ts            # Date, headline, wish, candle & camera view config
    │   ├── collection.ts          # Three collection cards, My Song & final video copy
    │   ├── poetry.ts              # Placeholder poems + language filters
    │   └── codextech.ts           # Confirmed facts, timeline milestones, gallery
    ├── hooks/
    │   ├── useFixedVoiceAudio.ts  # Single-source audio element + transport state
    │   ├── usePrefersReducedMotion.ts
    │   ├── useBodyScrollLock.ts
    │   └── useFocusTrap.ts
    ├── three/
    │   ├── CinematicOpeningScene.tsx  # Gold dust + orbiting orb/rings
    │   └── BirthdayCake3D.tsx         # Three-tier cake, 7 candles, camera rig
    ├── components/
    │   ├── VideoPlayer.tsx        # Custom accessible cinema player
    │   ├── AudioControlBar.tsx    # Transport for narration / ambience / song
    │   ├── BirthdayTuneBar.tsx    # Birthday tune: Mute + volume only (activation control only if blocked)
    │   ├── Waveform.tsx           # Decorative animated waveform
    │   ├── FloatingPhotoFrame.tsx # 3D-tilt floating photo frame
    │   ├── AmbientParticlesCanvas.tsx
    │   ├── CelebrationConfetti.tsx
    │   ├── ExperienceNav.tsx      # Desktop dock + mobile menu + progress bar
    │   ├── SectionHeading.tsx
    │   ├── CakeFallback.tsx       # CSS illustration when WebGL is unavailable
    │   └── SceneErrorBoundary.tsx
    ├── sections/
    │   ├── CinematicOpening.tsx
    │   ├── GardenSection.tsx      # Pre-warmed 3D garden (Continue → Fireworks)
    │   ├── FireworksSection.tsx   # Cinematic Fireworks Photo Reveal (WebGL + fallback)
    │   ├── StorySection.tsx
    │   ├── BirthdayRevealSection.tsx
    │   ├── CollectionSection.tsx
    │   ├── FinalVideoSection.tsx
    │   └── ClosingSection.tsx
    ├── fireworks/                 # Fireworks Photo Reveal scene modules
    │   ├── fireworksScene.ts      # Timeline orchestrator (rockets → bursts → photo formation)
    │   ├── nightSky.ts            # Midnight gradient, moon, haze/clouds, twinkling stars
    │   ├── fireworkParticles.ts   # CPU-physics rockets, trails, shells & crackle in one Points pool
    │   ├── smoke.ts               # Soft smoke residue puffs
    │   ├── photoFormation.ts      # GPU particle photograph, golden halo, border sparkles
    │   ├── fireworksAudio.ts      # Web Audio night soundscape (synthesized)
    │   ├── photoData.ts           # Fetches + decodes the offline particle payload
    │   ├── shared.ts              # Layout, palette, quality tiers, deterministic RNG
    │   ├── FireworksFallback.tsx  # CSS/DOM fallback (night sky + original <img> photo)
    │   └── fireworks.css
    └── features/                  # Lazy-loaded rooms
        ├── PoetryView.tsx
        ├── MySongView.tsx
        └── CodeXTechMemoriesView.tsx
```

---

## Media status

### Included and working

| Path | What it is |
| --- | --- |
| `public/media/audio/narration/chapter-01.mp3` … `chapter-07.mp3` | Seven freshly generated Hindi narrations (Edge Neural TTS voice `hi-IN-MadhurNeural`, rate `-8%`, pitch `-2Hz`), one per chapter |
| `public/media/audio/narration/narration-manifest.json` | Voice settings, paragraph counts and file sizes for the generated narration |
| `public/media/audio/birthday/birthday-tune.wav` | Original 37 s instrumental waltz generated by `scripts/generate-audio.py` |
| `public/media/audio/song/poetry-ambience.wav` | Original 36 s soft ambient pad generated by `scripts/generate-audio.py` |
| `public/media/audio/sfx/*.wav` | 14 original interface sound effects generated by `scripts/generate-audio.py`: `page-turn-forward`, `page-turn-back`, `chapter-transition`, `stage-whoosh`, `fireworks-to-story`, `photo-arrive`, `book-open`, `vinyl-open`, `gallery-open`, `lightbox-open`, `lightbox-close`, `sparkle`, `candle-blow`, `click` |
| `public/media/placeholders/*.svg` | 21 original, clearly-labelled placeholders |
| `public/media/photos/fireworks/photo.jpg` | The original supplied photograph for the Fireworks Photo Reveal (untouched, EXIF orientation 8 → upright 1599 × 899) |
| `public/media/fireworks/photo-particles.json` | Particle dataset generated offline from `photo.jpg` by `scripts/generate-fireworks-photo.py` (253 × 142 = 35,926 sampled positions + Lanczos-resampled real RGB colours, tiny 0.28-cell organic jitter; ~335 KB) |

Narration can be regenerated at any time (requires Python + `edge-tts`, internet access):

```bash
pip install edge-tts
npm run media:narration
```

Audio beds + sound effects: `npm run media:audio` (or `python scripts/generate-audio.py --only sfx` / `--only music`). Placeholders: `python scripts/generate-placeholders.py`.

Fireworks photo particles: `npm run media:fireworks` (or `python scripts/generate-fireworks-photo.py --input <photo> --target 36000`, default `--jitter 0.28`). It needs only Pillow, honours EXIF orientation, keeps the full frame (no crop/stretch), samples the real colours at each grid cell and writes `public/media/fireworks/photo-particles.json`. Regenerate it whenever the photograph is replaced.

### Fireworks audio

The Fireworks Photo Reveal ships **no recorded firework sounds**. `src/fireworks/fireworksAudio.ts` synthesizes the whole night soundscape live with the Web Audio API — rocket launch whoosh + rising whistle, deep explosion boom with noise body and airy tail, bright crackle / falling sparks, distant soft bursts, a quiet night-air ambience bed, and a soft chime shimmer while the photo assembles — locked to the visual timeline (`rocketLaunch` at launch, `explosion` at burst, `crackle` shortly after, `shimmer` as the climax shells open). It is a convincing approximation, **not** a realistic recording. Real recordings can be added later and played through the same `FireworksSoundSink` interface; the natural slots would be:

| Optional recorded asset | Used for |
| --- | --- |
| `launch-whoosh` | Rocket ascent whoosh / whistle |
| `explosion-boom` | Primary shell explosion (low boom + body + tail) |
| `crackle` | Falling sparks / secondary crackle after bursts |
| `distant-fireworks` | Low, soft far-away bursts at the edges of the sky |
| `night-ambience` | Quiet night-air / wind bed |
| `formation-shimmer` | Soft sparkle swell while the photo assembles |

The engine fades out and suspends its shared `AudioContext` after leaving the stage, and the `.wav` / `.mp3` files above (narration, birthday tune, interface SFX) are unaffected.

### Where each sound plays

| Sound | Trigger |
| --- | --- |
| `photo-arrive.wav` | Story opens directly (nav / hash): the first framed photograph settles into place. Skipped when arriving from Fireworks, whose bloom already covers the arrival |
| `fireworks-to-story.wav` | **Fireworks → Continue → Story**: the single soft 2.3 s bloom (warm Cadd9 pad, slow air, three mellow glass bells, faint shimmer) timed to the Story fade-in. The Continue click tick, the generic stage whoosh and `photo-arrive` are suppressed on this path; narration or any navigation pre-empts it |
| `page-turn-forward.wav` / `page-turn-back.wav` | Story Next / Previous and chapter tabs; Poetry next / previous / poem pick; closing a room |
| `chapter-transition.wav` | Chapter 7 → **Next**: a cinematic rise + bell arpeggio as narration stops and the birthday page opens |
| `stage-whoosh.wav` | Any other stage change via the nav or Continue buttons (including Garden → Fireworks and manual Story nav) |
| `book-open.wav` | Opening the Poetry reading room |
| `vinyl-open.wav` | Opening the My Song listening room |
| `gallery-open.wav` | Opening CodeXTech Memories |
| `lightbox-open.wav` / `lightbox-close.wav` | Opening / closing the gallery viewer |
| `sparkle.wav` | Entering the birthday page from the nav; relighting candles; replaying the cake |
| `candle-blow.wav` | Blowing out the seven candles |
| `click.wav` | Soft feedback tick on buttons/links that have no dedicated effect |

Sound effects are original synth (22050 Hz stereo WAV), generated by `scripts/generate-audio.py`; replace any file with your own recording if you prefer.

### Still needed from you

| What | Where to put it | Then change |
| --- | --- | --- |
| **My Song** — your original song | `public/media/audio/song/my-song.mp3` | Nothing. The room probes the file automatically and swaps the waiting state for the full player. |
| **Final personal video** — your recorded message | `public/media/videos/personal-message.mp4` | Nothing. The player detects it automatically and replaces the poster placeholder. |
| **Story photographs (7)** — childhood, beginning, shared moments, hackathon, collage, recent portrait, closing portrait | `public/media/photos/story/chapter-01.jpg` … `chapter-07.jpg` (or any filename) | `src/config/media.ts` → `MEDIA.photos.story` (or overwrite the placeholder files) |
| **Birthday photographs (4)** — already supplied | `public/media/photos/birthday/01-childhood.jpg`, `02-garden.jpg`, `03-embroidered.jpg`, `04-cap.jpg` | `src/config/media.ts` → `MEDIA.photos.birthday`, captions/alts in `BIRTHDAY.photographs` (`src/content/birthday.ts`) |
| **Collection card artwork (3)** | `public/media/photos/dashboard/` | `src/config/media.ts` → `MEDIA.photos.collection` |
| **My Song cover art** | `public/media/photos/song/cover.jpg` | `src/config/media.ts` → `MEDIA.photos.collection.songCover`, `isCoverPlaceholder: false` in `src/content/collection.ts` |
| **CodeXTech team photo + archive photos (6 used; 7 SVG placeholders exist)** | `public/media/photos/codextech/` (`team.jpg`, `memory-01.jpg` … `memory-06.jpg`, or overwrite the placeholder files) | `src/config/media.ts` → `MEDIA.photos.codextech` (`team`, `memory[]`); captions and `isPlaceholder: false` live in `src/content/codextech.ts` |
| **CodeXTech video clips (2)** | `public/media/videos/codextech/codextech-clip-01.mp4`, `codextech-clip-02.mp4` | `src/config/media.ts` → `MEDIA.videos.codextech`, set `isPlaceholder: false` on the matching gallery items in `src/content/codextech.ts` |
| **Your own poems** | — | Replace the clearly-labelled placeholder entries in `src/content/poetry.ts` (stanzas, titles, language, accent) |
| **Song title, artist, lyrics & notes** | — | `SONG` in `src/content/collection.ts` |

While `my-song.mp3` and `personal-message.mp4` are absent, the rooms still open normally: the `<audio>` / `<video>` element reports a load error and the waiting state replaces the player. (With `npm run dev` or `npm run preview`, Vite's single-page-app fallback answers the missing file with `index.html`, so the request shows as HTTP 200 `text/html` and the media element rejects it; on a plain static host without a fallback you will instead see a network `404` for each probe. Either way it is expected and harmless.) The same applies to the two CodeXTech clip slots, which are rendered as labelled posters until real clips are supplied.

See `public/media/README.md` for a shorter drop-in checklist.

---

## Run locally

```bash
npm install          # dependencies are already installed in this workspace
npm run dev          # development server → http://localhost:5173
npm run typecheck    # strict TypeScript, no emit
npm run build        # tsc -b && vite build → dist/
npm run preview      # serve the production build → http://localhost:4173
```

`vite.config.ts` uses `base: './'`, so the built `dist/` folder is portable and can be served from any sub-folder or static host.

---

## Experience notes

- **Audio rules**
  - **Nothing starts on the opening page.** Narration, poetry ambience, My Song and the final video still wait for a click. Every narration chapter, the birthday tune, the poetry ambience, My Song and the personal video call `pauseOthers()` before playing, so two sources can never overlap, and leaving a stage pauses everything.
  - **The birthday tune is automatic.** Pressing **Next** on Chapter 7 (or choosing *Birthday* in the nav) pauses the Chapter 7 narration immediately, plays the cinematic transition sound, starts the tune from inside the click gesture and reveals the scrapbook with a bloom. The tune is a single shared looping `HTMLAudioElement` owned by `src/lib/birthdayMusic.ts`; it is never restarted by camera views, candles or Replay, only muted/unmuted or its volume changed, and it stops + rewinds when you leave the birthday page. If the browser blocks autoplay (or pauses it), a small **Start music** button appears; if `birthday-tune.wav` is missing, a calm “Audio unavailable” note replaces the controls and the rest of the page keeps working.
  - **Interface sound effects** are managed by `src/lib/sfx.ts` on one shared channel: a new effect either replaces the previous one or is skipped by a soft priority/cooldown rule (click < page/room/lightbox < sparkle/stage < Fireworks→Story bloom / chapter transition), so effects never stack on each other, same-sound repeats are throttled (~110–1200 ms), and none is ever triggered from an animation frame. Effects are not registered with the media bus, so pausing narration or music never swallows a page turn; they respect the page being hidden and fail quietly if an individual file is missing. A single generic click tick is delegated at the document level and is skipped whenever the same click already triggered a dedicated effect or the control opts out with `data-no-click-sfx`. The Fireworks→Story bloom is also stopped and rewound immediately whenever narration or another media element starts (`audioBus` / `useFixedVoiceAudio`), the visitor navigates away, or the tab is hidden, so it never overlaps other audio.
- **Fireworks Photo Reveal** — Garden’s **Continue** unlocks the Web Audio night soundscape inside the click, holds the live garden beneath a ~1.4 s crossfade, and opens the `#/fireworks` stage (hidden from the navigation dock so the eight original stages and their progress bar are untouched). The first rocket launches almost immediately; after ~8.5 s of shells, three climax shells burst into the particle photograph, and **Continue** appears only once formation and halo have settled. On slower devices the firework pool, DPR cap and border sparkle count scale down (`low` / `medium` / `high`), while every tier draws the complete dense particle photograph (DPR cap 1.5 on phones, 1.75 on high-tier displays) so the face, eyes, rose and jewellery stay crisp and gap-free; `prefers-reduced-motion` skips rockets and trails and reveals the photo almost immediately. Without WebGL (or if the context is lost / particle data fails) a CSS/DOM night sky with the original `<img>` photograph and the same audio cues takes over. Leaving the stage cancels the render loop, disposes every geometry, material and texture, removes listeners/observers and fades + suspends the audio context.
- **3D loading** — Three.js and React Three Fiber stay out of the initial download. Each scene is `React.lazy`-loaded inside an error boundary; if WebGL is unavailable, a pure-CSS cake / backdrop is shown instead.
- **Reduced motion** — `prefers-reduced-motion` switches off drifting particles, float/tilt effects, confetti, slow rotations and long transitions; the 3D scenes render static frames instead of continuous loops.
- **Keyboard** — skip link, visible gold focus rings, arrow-key/Home/End tab navigation for story chapters, full controls on all audio and video, `Escape` to close the mobile menu and full-screen viewer, focus trap + focus restore in the viewer. The video player shell itself is focusable (it is a labelled `role="group"`), so once it has focus the shortcuts `Space`/`K` (play/pause), `←`/`→` (seek 5 s), `M` (mute) and `F` (fullscreen) work; when a control button or slider inside it has focus, the usual native button/slider keys apply instead.
- **Responsive** — designed and checked for 1440, 1280, 768 and 390 px widths; long Hindi headings and large display type wrap or scale with `clamp()`.
- **Placeholders** — every placeholder is labelled as such in the UI (badge on photographs, “Placeholder art” on cards, explicit waiting states for My Song and the final video). No personal facts, poems, lyrics, roles, achievements or quotes were invented. Only the confirmed CodeXTech facts are shown: formed 12 September 2026, Supriya joined 18 July 2026, Tech Zephyr 4.0 Web Hackathon at IIT Bhubaneswar on 10 October 2026, and selection for the Grand Finale.

---

## Credits

- Fonts: Cormorant Garamond, Inter and Noto Serif Devanagari via Google Fonts (loaded in `index.html`; system fallbacks are defined in CSS).
- Narration: Microsoft Edge Neural TTS (`hi-IN-MadhurNeural`) via the `edge-tts` Python package.
- Built with React, Vite, Tailwind CSS, Three.js, React Three Fiber, Drei, Framer Motion, GSAP and Lucide.
