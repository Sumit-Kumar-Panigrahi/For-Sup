import { MEDIA } from '../config/media';

/**
 * Poetry room content.
 * -----------------------------------------------------------
 * Every entry below is clearly labelled as a placeholder. No lines are
 * presented as the creator's original writing. Replace these entries with
 * your own poems in Hindi and/or English — the reading room will adapt.
 */

export type PoemLanguage = 'hi' | 'en' | 'bilingual';
export type PoetryFilter = 'all' | 'hi' | 'en';

export interface Poem {
  id: string;
  index: string;
  language: PoemLanguage;
  tag: string;
  title: string;
  subtitle: string;
  /** An array of stanzas; each stanza is an array of lines. */
  stanzas: string[][];
  /** Subtle radial colour used behind the poem while it is open. */
  accent: string;
  isPlaceholder: boolean;
}

export const POETRY_META = {
  eyebrow: 'The Reading Room',
  title: 'Poetry',
  intro: 'Hindi and English verse, read line by line.',
  disclaimer: 'Placeholder poems — replace them with your own.',
  ambienceSrc: MEDIA.audio.poetryAmbience,
  ambienceLabel: 'Soft Ambience',
  ambienceNote: 'Starts only when you press play.',
  filters: [
    { id: 'all', label: 'All' },
    { id: 'hi', label: 'हिंदी' },
    { id: 'en', label: 'English' },
  ] as const,
} as const;

export const POEMS: Poem[] = [
  {
    id: 'poem-01',
    index: '01',
    language: 'hi',
    tag: 'हिंदी · Placeholder',
    title: '[कविता शीर्षक — 01]',
    subtitle: '[तारीख़ या छोटा नोट — वैकल्पिक]',
    stanzas: [
      [
        '[पहली पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[दूसरी पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[तीसरी पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[चौथी पंक्ति — यहाँ आपकी मूल कविता आएगी]',
      ],
      [
        '[पाँचवीं पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[छठी पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[सातवीं पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[आठवीं पंक्ति — यहाँ आपकी मूल कविता आएगी]',
      ],
    ],
    accent: 'rgba(214, 183, 122, 0.16)',
    isPlaceholder: true,
  },
  {
    id: 'poem-02',
    index: '02',
    language: 'en',
    tag: 'English · Placeholder',
    title: '[Poem Title — 02]',
    subtitle: '[Date or short note — optional]',
    stanzas: [
      [
        '[First line — your original English verse will live here]',
        '[Second line — your original English verse will live here]',
        '[Third line — your original English verse will live here]',
        '[Fourth line — your original English verse will live here]',
      ],
      [
        '[Fifth line — your original English verse will live here]',
        '[Sixth line — your original English verse will live here]',
        '[Seventh line — your original English verse will live here]',
        '[Eighth line — your original English verse will live here]',
      ],
    ],
    accent: 'rgba(190, 164, 126, 0.14)',
    isPlaceholder: true,
  },
  {
    id: 'poem-03',
    index: '03',
    language: 'bilingual',
    tag: 'हिंदी & English · Placeholder',
    title: '[Poem Title — 03]',
    subtitle: '[Bilingual placeholder]',
    stanzas: [
      [
        '[पहली पंक्ति — मूल कविता के लिए स्थान]',
        '[दूसरी पंक्ति — मूल कविता के लिए स्थान]',
      ],
      [
        '[First line — reserved for your original verse]',
        '[Second line — reserved for your original verse]',
      ],
    ],
    accent: 'rgba(226, 202, 156, 0.13)',
    isPlaceholder: true,
  },
  {
    id: 'poem-04',
    index: '04',
    language: 'hi',
    tag: 'हिंदी · Placeholder',
    title: '[कविता शीर्षक — 04]',
    subtitle: '[तारीख़ या छोटा नोट — वैकल्पिक]',
    stanzas: [
      [
        '[पहली पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[दूसरी पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[तीसरी पंक्ति — यहाँ आपकी मूल कविता आएगी]',
      ],
      [
        '[चौथी पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[पाँचवीं पंक्ति — यहाँ आपकी मूल कविता आएगी]',
        '[छठी पंक्ति — यहाँ आपकी मूल कविता आएगी]',
      ],
    ],
    accent: 'rgba(205, 176, 126, 0.14)',
    isPlaceholder: true,
  },
];

export function filterPoems(filter: PoetryFilter): Poem[] {
  if (filter === 'all') return POEMS;
  if (filter === 'hi') return POEMS.filter((poem) => poem.language === 'hi' || poem.language === 'bilingual');
  return POEMS.filter((poem) => poem.language === 'en' || poem.language === 'bilingual');
}
