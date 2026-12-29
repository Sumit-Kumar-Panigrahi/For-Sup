export type StageId =
  | 'opening'
  | 'garden'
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
