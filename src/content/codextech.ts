import { MEDIA, PLACEHOLDER_PATHS } from '../config/media';

/**
 * CodeXTech Memories archive.
 * -----------------------------------------------------------
 * Only the confirmed facts and dates supplied for this project appear here:
 *   - CodeXTech formation: 12 September 2026
 *   - Supriya joined CodeXTech: 18 July 2026
 *   - IIT Bhubaneswar Tech Zephyr 4.0 Web Hackathon: 10 October 2026
 *   - CodeXTech was selected for the Grand Finale
 *
 * No other events, achievements, conversations, team roles or milestones are
 * invented. Anything not yet known is shown as a clearly labelled placeholder
 * for the creator to fill in.
 */

export interface ArchiveMedia {
  id: string;
  kind: 'photo' | 'video';
  src: string;
  posterSrc?: string;
  caption: string;
  isPlaceholder: boolean;
}

export interface ArchiveMilestone {
  id: string;
  order: string;
  phase: string;
  dateLabel: string;
  title: string;
  summary: string;
  details: string[];
  media: ArchiveMedia[];
}

export const CODEXTECH = {
  eyebrow: 'The Archive',
  title: 'CodeXTech Memories',
  subtitle: 'The team, the hackathon, and the road to the Grand Finale.',
  note: 'Only confirmed dates are shown.',
  facts: [
    { label: 'Formation', value: '12 September 2026' },
    { label: 'Supriya joins', value: '18 July 2026' },
    { label: 'Tech Zephyr 4.0', value: '10 October 2026' },
    { label: 'Grand Finale', value: 'Selected' },
  ],
  team: {
    eyebrow: 'The Team',
    title: 'CodeXTech',
    imageSrc: MEDIA.photos.codextech.team,
    imageAlt: 'Placeholder for a CodeXTech team photograph',
    isPlaceholder: true,
    note: 'A team photograph will appear here.',
  },
  mediaFolder: PLACEHOLDER_PATHS.codextechPhotos,
  videoFolder: PLACEHOLDER_PATHS.codextechVideos,
} as const;

export const MILESTONES: ArchiveMilestone[] = [
  {
    id: 'formation',
    order: '01',
    phase: 'Formation',
    dateLabel: '12 September 2026',
    title: 'CodeXTech is formed',
    summary: 'CodeXTech was formed on 12 September 2026.',
    details: [
      'Confirmed date: 12 September 2026.',
      'Add your own notes and photographs from the beginning of the team here.',
    ],
    media: [
      {
        id: 'formation-photo',
        kind: 'photo',
        src: MEDIA.photos.codextech.memory[0],
        caption: 'Placeholder — CodeXTech formation day',
        isPlaceholder: true,
      },
    ],
  },
  {
    id: 'supriya-joins',
    order: '02',
    phase: 'A New Chapter',
    dateLabel: '18 July 2026',
    title: 'Supriya joins CodeXTech',
    summary: 'Supriya joined CodeXTech on 18 July 2026.',
    details: [
      'Confirmed date: 18 July 2026.',
      'Add photographs and notes from this chapter here.',
    ],
    media: [
      {
        id: 'supriya-joins-photo',
        kind: 'photo',
        src: MEDIA.photos.codextech.memory[2],
        caption: 'Placeholder — 18 July, Supriya joins CodeXTech',
        isPlaceholder: true,
      },
    ],
  },
  {
    id: 'tech-zephyr',
    order: '03',
    phase: 'Hackathon',
    dateLabel: '10 October 2026',
    title: 'IIT Bhubaneswar — Tech Zephyr 4.0 Web Hackathon',
    summary:
      'CodeXTech took part in the IIT Bhubaneswar Tech Zephyr 4.0 Web Hackathon on 10 October 2026.',
    details: [
      'Confirmed event date: 10 October 2026.',
      'Event: Tech Zephyr 4.0 Web Hackathon, IIT Bhubaneswar.',
      'Add hackathon photographs, project notes, and memories here.',
    ],
    media: [
      {
        id: 'tech-zephyr-photo',
        kind: 'photo',
        src: MEDIA.photos.codextech.memory[4],
        caption: 'Placeholder — Tech Zephyr 4.0, 10 October 2026',
        isPlaceholder: true,
      },
    ],
  },
  {
    id: 'grand-finale',
    order: '04',
    phase: 'Selection',
    dateLabel: 'Grand Finale',
    title: 'Selected for the Grand Finale',
    summary: 'CodeXTech was selected for the Grand Finale.',
    details: [
      'Add Grand Finale photographs, notes, and highlights here when available.',
    ],
    media: [
      {
        id: 'grand-finale-photo',
        kind: 'photo',
        src: MEDIA.photos.codextech.memory[5],
        caption: 'Placeholder — Grand Finale selection',
        isPlaceholder: true,
      },
    ],
  },
  {
    id: 'archive',
    order: '05',
    phase: 'Archive',
    dateLabel: 'Photographs & videos',
    title: 'Moments from the archive',
    summary: 'A gallery for the CodeXTech photographs and video clips still to be added.',
    details: [
      'Add remaining CodeXTech photographs and short video clips here.',
    ],
    media: [
      {
        id: 'archive-photo-01',
        kind: 'photo',
        src: MEDIA.photos.codextech.memory[3],
        caption: 'Placeholder — A moment from the CodeXTech journey',
        isPlaceholder: true,
      },
      {
        id: 'archive-photo-02',
        kind: 'photo',
        src: MEDIA.photos.codextech.memory[6],
        caption: 'Placeholder — Captured memories',
        isPlaceholder: true,
      },
      {
        id: 'archive-video-01',
        kind: 'video',
        src: MEDIA.videos.codextech.clip01,
        posterSrc: MEDIA.photos.codextech.memory[3],
        caption: 'Placeholder — CodeXTech video clip 01',
        isPlaceholder: true,
      },
      {
        id: 'archive-video-02',
        kind: 'video',
        src: MEDIA.videos.codextech.clip02,
        posterSrc: MEDIA.photos.codextech.memory[6],
        caption: 'Placeholder — CodeXTech video clip 02',
        isPlaceholder: true,
      },
    ],
  },
];

export interface GalleryItem extends ArchiveMedia {
  milestoneTitle: string;
  milestoneDate: string;
}

export const GALLERY: GalleryItem[] = MILESTONES.flatMap((milestone) =>
  milestone.media.map((item) => ({
    ...item,
    milestoneTitle: milestone.title,
    milestoneDate: milestone.dateLabel,
  }))
);
