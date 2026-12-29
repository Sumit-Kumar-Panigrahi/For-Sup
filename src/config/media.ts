import { mediaPath } from '../lib/media';

/**
 * Central Media Manifest
 * -----------------------------------------------------------
 * Every photograph, poster, video and audio path in the experience is listed
 * here. To use real media, drop the file into the matching folder under
 * /public/media/ and change the single path below. No component edits needed.
 *
 * Placeholders are original, clearly-labelled SVGs from
 * scripts/generate-placeholders.py. No stock photographs are used.
 */

const asset = (path: string) => mediaPath(`media/${path}`);

export const PLACEHOLDER_PATHS = {
  storyPhotos: 'public/media/photos/story/',
  birthdayPortrait: 'public/media/photos/birthday/',
  collectionPhotos: 'public/media/photos/dashboard/',
  codextechPhotos: 'public/media/photos/codextech/',
  codextechVideos: 'public/media/videos/codextech/',
  personalVideo: 'public/media/videos/personal-message.mp4',
  personalSong: 'public/media/audio/song/my-song.mp3',
} as const;

export const MEDIA = {
  photos: {
    story: {
      ch01: asset('photos/story/chapter-01.jpg'),
      ch02: asset('photos/story/chapter-02.jpg'),
      ch03: asset('photos/story/chapter-03.jpg'),
      ch04: asset('photos/story/chapter-04.jpg'),
      ch05: asset('photos/story/chapter-05.jpg'),
      ch06: asset('photos/story/chapter-06.jpg'),
      ch07: asset('photos/story/chapter-07.jpg'),
    },
    /** The four real birthday photographs, shown as Polaroids in reading order. */
    birthday: {
      photo1: asset('photos/birthday/01-childhood.jpg'),
      photo2: asset('photos/birthday/02-garden.jpg'),
      photo3: asset('photos/birthday/03-embroidered.jpg'),
      photo4: asset('photos/birthday/04-cap.jpg'),
    },
    beforeAfter: {
      childhood: asset('photos/before-after/childhood.jpg'),
    },
    /** The original supplied photograph for the Fireworks Photo Reveal.
     *  The same file is the input of scripts/generate-fireworks-photo.py and
     *  the graceful non-WebGL fallback. */
    fireworks: {
      photo: asset('photos/fireworks/photo.jpg'),
    },
    collection: {
      poetry: asset('placeholders/dashboard-poetry.svg'),
      song: asset('placeholders/dashboard-song.svg'),
      codextech: asset('placeholders/dashboard-codextech.svg'),
      songCover: asset('placeholders/song-cover.svg'),
    },
    codextech: {
      team: asset('placeholders/codextech-team.svg'),
      memory: [
        asset('placeholders/codextech-01.svg'),
        asset('placeholders/codextech-02.svg'),
        asset('placeholders/codextech-03.svg'),
        asset('placeholders/codextech-04.svg'),
        asset('placeholders/codextech-05.svg'),
        asset('placeholders/codextech-06.svg'),
        asset('placeholders/codextech-07.svg'),
      ],
    },
  },

  /** Offline-preprocessed particle data for the Fireworks Photo Reveal.
   *  Regenerate with `npm run media:fireworks` after replacing the photograph. */
  fireworks: {
    particles: asset('fireworks/photo-particles.json'),
  },

  videos: {
    /** The creator's personal recorded message — not a team video. */
    personalMessage: {
      src: asset('videos/personal-message.mp4'),
      poster: asset('placeholders/final-video-poster.svg'),
    },
    codextech: {
      clip01: asset('videos/codextech/codextech-clip-01.mp4'),
      clip02: asset('videos/codextech/codextech-clip-02.mp4'),
    },
    beforeAfter: {
      after: asset('videos/before-after/after-video.mp4'),
    },
  },

  audio: {
    /**
     * Seven Hindi narration chapters generated with Microsoft Edge Neural TTS
     * (voice hi-IN-MadhurNeural, rate -8%, pitch -2Hz) by
     * scripts/generate-narration.py. Never replaced by browser SpeechSynthesis.
     */
    narration: [
      asset('audio/narration/chapter-01.mp3'),
      asset('audio/narration/chapter-02.mp3'),
      asset('audio/narration/chapter-03.mp3'),
      asset('audio/narration/chapter-04.mp3'),
      asset('audio/narration/chapter-05.mp3'),
      asset('audio/narration/chapter-06.mp3'),
      asset('audio/narration/chapter-07.mp3'),
    ],
    /**
     * Original royalty-free instrumental waltz generated locally by
     * scripts/generate-audio.py. Replace with your own tune whenever you like.
     */
    birthdayTune: asset('audio/birthday/birthday-tune.wav'),
    /** The creator's own song — intentionally empty until supplied. */
    personalSong: asset('audio/song/my-song.mp3'),
    /** Supplied song for the Garden Experience (exact uploaded Kiss_the_rain.mpeg). */
    gardenSong: asset('audio/garden/kiss-the-rain.mpeg'),
    /** Soft original ambience pad, generated locally. */
    poetryAmbience: asset('audio/song/poetry-ambience.wav'),
    /**
     * Original interface sound effects, synthesized locally by
     * scripts/generate-audio.py (no samples, no downloads). They are played by
     * the central sound manager in src/lib/sfx.ts.
     */
    sfx: {
      pageForward: asset('audio/sfx/page-turn-forward.wav'),
      pageBack: asset('audio/sfx/page-turn-back.wav'),
      chapterTransition: asset('audio/sfx/chapter-transition.wav'),
      stageWhoosh: asset('audio/sfx/stage-whoosh.wav'),
      /** One soft warm bloom for Fireworks → Story (replaces the whoosh cue on that path only). */
      fireworksToStory: asset('audio/sfx/fireworks-to-story.wav'),
      photoArrive: asset('audio/sfx/photo-arrive.wav'),
      bookOpen: asset('audio/sfx/book-open.wav'),
      vinylOpen: asset('audio/sfx/vinyl-open.wav'),
      galleryOpen: asset('audio/sfx/gallery-open.wav'),
      lightboxOpen: asset('audio/sfx/lightbox-open.wav'),
      lightboxClose: asset('audio/sfx/lightbox-close.wav'),
      sparkle: asset('audio/sfx/sparkle.wav'),
      candleBlow: asset('audio/sfx/candle-blow.wav'),
      click: asset('audio/sfx/click.wav'),
    },
  },
} as const;
