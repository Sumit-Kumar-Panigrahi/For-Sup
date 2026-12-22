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
  /**
   * Sup's four birthday photographs for the scrapbook collage, in the order
   * they were given (left-to-right, top row then bottom row on desktop).
   * `position` is the CSS object-position used to frame each one inside the
   * 4:5 Polaroid window.
   */
  photographs: [
    {
      src: MEDIA.photos.birthday.photo1,
      alt: 'Sup as a young girl wearing a yellow headband, a blue top and a pink-and-yellow skirt',
      caption: 'birthday girl',
      position: '50% 38%',
    },
    {
      src: MEDIA.photos.birthday.photo2,
      alt: 'Sup in a blue-grey saree with a rosette badge, standing in a flower garden',
      caption: 'birthday girl',
      position: '50% 45%',
    },
    {
      src: MEDIA.photos.birthday.photo3,
      alt: 'Sup smiling in a pink embroidered dress with silver jhumkas',
      caption: 'birthday girl',
      position: '50% 35%',
    },
    {
      src: MEDIA.photos.birthday.photo4,
      alt: 'Sup in a grey cap with a pink flower tucked beside her ear, a green hillside behind her',
      caption: 'birthday girl',
      position: '50% 30%',
    },
  ],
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
