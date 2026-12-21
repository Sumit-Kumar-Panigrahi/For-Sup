# For Sup — A Cinematic Birthday Experience

A premium, cinematic 3D birthday website built from scratch for **Supriya (“Sup”)**.

The journey runs through six stages:

1. **Opening** — a cinematic “For Sup” title card with drifting gold dust and an orbiting gold keepsake rendered with React Three Fiber (lazy-loaded, with a CSS fallback).
2. **The Story** — seven Hindi chapters, word-for-word as approved, each with its own pre-recorded narration (`hi-IN-MadhurNeural`), a floating photo frame and chapter navigation.
3. **Happy Birthday** — `18 JANUARY 2007`, `HAPPY BIRTHDAY`, `SUP`, the birthday wish, a real interactive 3D three-tier cake with seven candles (blow out / relight), four camera views, replay and confetti. The birthday tune starts by itself as the page opens (after the Chapter 7 → Next transition, or from the nav), loops for as long as you stay, and has only a small Mute toggle + volume slider — no manual Play button. If the browser blocks autoplay, one small “Start music” control appears.
4. **The Collection** — exactly three keepsakes: **Poetry** (language switch, previous/next, line-by-line mode, optional ambience), **My Song** (polished waiting state until the original track is supplied), **CodeXTech Memories** (confirmed facts, a five-entry expandable timeline, an eight-slot gallery — six photographs and two video slots — and a full-screen viewer with focus trap).
5. **A Personal Message** — a custom cinema player for the final video, with play/pause, seek, volume, mute, replay, fullscreen and keyboard shortcuts. Shows a poster placeholder until the video is supplied.
6. **Closing** — a minimal “Happy Birthday, Sup.” screen with replay.

No file, image, audio or text asset was copied from any other project folder. All placeholders are original SVGs generated for this site, the narration MP3s were freshly generated from the story text, the two instrumental audio beds and all thirteen interface sound effects were synthesized locally (band-limited noise + sine bells, no samples, no downloads).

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
│       └── audio/
│           ├── narration/         # chapter-01..07.mp3 + narration-manifest.json
│           ├── birthday/          # birthday-tune.wav (original generated waltz)
│           ├── sfx/               # 13 original generated interface sound effects (.wav)
│           └── song/              # poetry-ambience.wav (original generated pad)
│                                  # my-song.mp3 is intentionally absent until supplied
├── scripts/
│   ├── generate-placeholders.py   # rebuilds the SVG placeholders
│   ├── generate-narration.py      # edge-tts hi-IN-MadhurNeural, rate -8%, pitch -2Hz
│   └── generate-audio.py          # synthesizes the birthday tune, poetry ambience and 13 SFX
└── src/
    ├── main.tsx                   # React entry
    ├── App.tsx                    # Six-stage shell, hash routing, focus + title management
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
    │   ├── StorySection.tsx
    │   ├── BirthdayRevealSection.tsx
    │   ├── CollectionSection.tsx
    │   ├── FinalVideoSection.tsx
    │   └── ClosingSection.tsx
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
| `public/media/audio/sfx/*.wav` | 13 original interface sound effects generated by `scripts/generate-audio.py`: `page-turn-forward`, `page-turn-back`, `chapter-transition`, `stage-whoosh`, `photo-arrive`, `book-open`, `vinyl-open`, `gallery-open`, `lightbox-open`, `lightbox-close`, `sparkle`, `candle-blow`, `click` |
| `public/media/placeholders/*.svg` | 21 original, clearly-labelled placeholders |

Narration can be regenerated at any time (requires Python + `edge-tts`, internet access):

```bash
pip install edge-tts
npm run media:narration
```

Audio beds + sound effects: `npm run media:audio` (or `python scripts/generate-audio.py --only sfx` / `--only music`). Placeholders: `python scripts/generate-placeholders.py`.

### Where each sound plays

| Sound | Trigger |
| --- | --- |
| `photo-arrive.wav` | Story opens: the first framed photograph settles into place |
| `page-turn-forward.wav` / `page-turn-back.wav` | Story Next / Previous and chapter tabs; Poetry next / previous / poem pick; closing a room |
| `chapter-transition.wav` | Chapter 7 → **Next**: a cinematic rise + bell arpeggio as narration stops and the birthday page opens |
| `stage-whoosh.wav` | Any other stage change via the nav or Continue buttons |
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
| **Birthday portrait** | `public/media/photos/birthday/portrait.jpg` | `src/config/media.ts` → `MEDIA.photos.birthday.portrait`, and set `isPlaceholder: false` in `src/content/birthday.ts` |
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
  - **Interface sound effects** are managed by `src/lib/sfx.ts` on one shared channel: a new effect either replaces the previous one or is skipped by a soft priority/cooldown rule (click < page/room/lightbox < sparkle/stage < chapter transition), so effects never stack on each other, same-sound repeats are throttled (~110–1200 ms), and none is ever triggered from an animation frame. Effects are not registered with the media bus, so pausing narration or music never swallows a page turn; they respect the page being hidden and fail quietly if an individual file is missing. A single generic click tick is delegated at the document level and is skipped whenever the same click already triggered a dedicated effect.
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

listen when i click next and did any thing animation is working also but i want it sound when animations occur sound also  made automatically and when i am i 7th chapter when i click next it make me to go birthday page and add animation sound when it going to next page and the tune present in birthday page will always play autoplay delete the showing feature of the song it will play everytime no need of manual play

Also make a feature for Python ascii art with the text Sup or Happy Birthday which is surprise

tell everything about how i met her in a video and there is feature of cake cutting

make a little secret for thanking her to coming into my life 