import { MEDIA } from '../config/media';

export type CakeView = 'classic' | 'close' | 'crown' | 'wide';

export interface CakeViewOption {
  id: CakeView;
  label: string;
}

export const BIRTHDAY = {
  date: '18 JANUARY 2007',
  headline: 'HAPPY BIRTHDAY',
  name: 'SUP',
  wishHeadline: 'Wishing You Endless Happiness!',
  wishBody:
    'May every new day bring a reason to smile, every dream find its wings, and every year become a beautiful chapter of your life.',
  portrait: {
    src: MEDIA.photos.birthday.portrait,
    alt: 'Placeholder frame for a birthday portrait',
    isPlaceholder: true,
    caption: 'Birthday portrait placeholder',
  },
  tune: {
    src: MEDIA.audio.birthdayTune,
    label: 'Birthday Tune',
    note: 'An original instrumental waltz, composed for this experience. It starts by itself when the birthday page opens and loops while you stay.',
  },
  candleCount: 7,
  cakeViews: [
    { id: 'classic', label: 'Classic' },
    { id: 'close', label: 'Close-up' },
    { id: 'crown', label: 'Crown' },
    { id: 'wide', label: 'Wide' },
  ] as CakeViewOption[],
} as const;
