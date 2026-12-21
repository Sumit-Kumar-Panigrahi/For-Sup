import { MEDIA, PLACEHOLDER_PATHS } from '../config/media';

export type CollectionId = 'poetry' | 'song' | 'codextech';

export interface CollectionCard {
  id: CollectionId;
  index: string;
  kicker: string;
  title: string;
  subtitle: string;
  cta: string;
  /** Descriptive accessible name used for the card button. */
  ariaLabel: string;
  imageSrc: string;
  imageAlt: string;
  isImagePlaceholder: boolean;
}

export const COLLECTION = {
  eyebrow: 'The Collection',
  title: 'Three Keepsakes',
  subtitle: 'Words, a song, and a few memories.',
  cards: [
    {
      id: 'poetry',
      index: '01',
      kicker: 'Words',
      title: 'Poetry',
      subtitle: 'Hindi and English verse, revealed line by line.',
      cta: 'Open',
      ariaLabel: 'Open the Poetry reading room',
      imageSrc: MEDIA.photos.collection.poetry,
      imageAlt: 'Placeholder artwork for the Poetry room',
      isImagePlaceholder: true,
    },
    {
      id: 'song',
      index: '02',
      kicker: 'Sound',
      title: 'My Song',
      subtitle: 'One original track, with a place for your own recording.',
      cta: 'Open',
      ariaLabel: 'Open the My Song listening room',
      imageSrc: MEDIA.photos.collection.song,
      imageAlt: 'Placeholder artwork for the My Song room',
      isImagePlaceholder: true,
    },
    {
      id: 'codextech',
      index: '03',
      kicker: 'Memory',
      title: 'CodeXTech Memories',
      subtitle: 'The team timeline, the hackathon, and the Grand Finale.',
      cta: 'Open',
      ariaLabel: 'Explore the CodeXTech Memories archive',
      imageSrc: MEDIA.photos.collection.codextech,
      imageAlt: 'Placeholder artwork for the CodeXTech archive',
      isImagePlaceholder: true,
    },
  ] as CollectionCard[],
  finalCta: {
    label: 'One last thing',
    text: 'A personal video message is waiting.',
    button: 'Watch the message',
    ariaLabel: 'Continue to the final video',
  },
} as const;

export const SONG = {
  eyebrow: 'My Song',
  title: '[My Song Title Placeholder]',
  artist: '[Artist / Personal Recording Placeholder]',
  note: 'A listening room for one original song.',
  coverSrc: MEDIA.photos.collection.songCover,
  coverAlt: 'Placeholder album artwork for My Song',
  isCoverPlaceholder: true,
  audioSrc: MEDIA.audio.personalSong,
  expectedPath: PLACEHOLDER_PATHS.personalSong,
  missingHeadline: 'The original song is not here yet',
  missingBody:
    'When the recording is added, the player will pick it up automatically. No substitute track is played.',
  lyricsLabel: 'Lyrics & notes',
  lyricsPlaceholder: [
    '[Lyrics and personal notes will appear here with the song.]',
    '[The room stays quietly ready until then.]',
  ],
} as const;

export const FINAL_VIDEO = {
  eyebrow: 'One Last Thing',
  title: 'A Personal Message',
  subtitle: 'A few words, recorded just for you.',
  videoSrc: MEDIA.videos.personalMessage.src,
  posterSrc: MEDIA.videos.personalMessage.poster,
  posterAlt: 'Placeholder poster with a play symbol for the personal video message',
  expectedPath: PLACEHOLDER_PATHS.personalVideo,
  placeholderHeadline: 'The personal video is not here yet',
  placeholderBody:
    'Add the recorded message at the path below and this player will pick it up automatically. No substitute video is shown.',
  placeholderBadge: 'Personal video placeholder',
  note: 'This is a personal message, not a team video.',
} as const;
