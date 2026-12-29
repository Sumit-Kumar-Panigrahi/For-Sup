export type StageId =
  | 'opening'
  | 'garden'
  | 'fireworks'
  | 'story'
  | 'birthday'
  | 'before-after'
  | 'collection'
  | 'video'
  | 'closing';

export interface StageDef {
  id: StageId;
  label: string;
  /** Short label used by the desktop dock and mobile menu. */
  navLabel: string;
  /** Document title while this stage is active. */
  title: string;
  /** Set to false for cinematic interstitials that are routable but do not
   *  alter the existing journey navigation. */
  inNav?: boolean;
}

export const STAGES: StageDef[] = [
  {
    id: 'opening',
    label: 'Opening',
    navLabel: 'Intro',
    title: 'For Sup — A Cinematic Birthday Experience',
  },
  {
    id: 'garden',
    label: 'The Garden',
    navLabel: 'Garden',
    title: 'Supriya · The Garden',
  },
  {
    id: 'fireworks',
    label: 'Fireworks Photo Reveal',
    navLabel: 'Fireworks',
    title: 'Fireworks · For Sup',
    inNav: false,
  },
  {
    id: 'story',
    label: 'The Story',
    navLabel: 'Story',
    title: 'The Story · For Sup',
  },
  {
    id: 'birthday',
    label: 'Happy Birthday',
    navLabel: 'Birthday',
    title: 'Happy Birthday, Sup',
  },
  {
    id: 'before-after',
    label: 'Before & After',
    navLabel: 'Surprise',
    title: 'Before & After · For Sup',
  },
  {
    id: 'collection',
    label: 'The Collection',
    navLabel: 'Collection',
    title: 'The Collection · For Sup',
  },
  {
    id: 'video',
    label: 'A Personal Message',
    navLabel: 'Video',
    title: 'A Personal Message · For Sup',
  },
  {
    id: 'closing',
    label: 'Closing',
    navLabel: 'End',
    title: 'Until Next Time · For Sup',
  },
];

export const STAGE_IDS = STAGES.map((stage) => stage.id);

/** Stages shown in the journey dock and mobile menu (unchanged from before
 *  the fireworks interstitial was added). */
export const NAV_STAGES: StageDef[] = STAGES.filter((stage) => stage.inNav !== false);

export function isStageId(value: string): value is StageId {
  return (STAGE_IDS as string[]).includes(value);
}

/** Parse a location hash such as `#/story` into a valid stage id. */
export function stageFromHash(hash: string): StageId {
  const candidate = hash.replace(/^#\/?/, '').toLowerCase();
  return isStageId(candidate) ? candidate : 'opening';
}

export function hashForStage(stage: StageId): string {
  return `#/${stage}`;
}
