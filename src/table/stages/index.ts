import type { StageId } from '../day';
import type { StageModule } from '../stage';

export interface StageEntry {
  /** The object on the table and what it stands for, for screen readers. */
  readonly object: string;
  readonly name: string;
  /** It hides the window, so the film can rest meanwhile. */
  readonly covers: boolean;
  /** It brings its own way in and out. The others open and close like an iris. */
  readonly ownEntrance: boolean;
  /** The page with all the numbers. */
  readonly more: { readonly href: string; readonly label: string } | null;
  load(): Promise<StageModule>;
}

export const STAGES: Record<StageId, StageEntry> = {
  about: {
    object: 'Picture frame',
    name: 'About',
    covers: false,
    ownEntrance: true,
    more: null,
    load: () => import('./about/about'),
  },
  code: {
    object: 'Espresso machine',
    name: 'Code',
    covers: true,
    ownEntrance: false,
    more: { href: '/code', label: 'Code dashboard' },
    load: () => import('./code/code'),
  },
  dinner: {
    object: 'Dinner plate',
    name: 'Dinner',
    covers: true,
    ownEntrance: false,
    more: { href: '/dashboard/glucose', label: 'Glucose dashboard' },
    load: () => import('./dinner/dinner'),
  },
  laptop: {
    object: 'Laptop',
    name: 'Projects',
    covers: true,
    ownEntrance: false,
    more: { href: '/code', label: 'Code dashboard' },
    load: () => import('./laptop/laptop'),
  },
  races: {
    object: 'Race medals',
    name: 'Races',
    covers: false,
    ownEntrance: true,
    more: { href: '/dashboard/races', label: 'Races dashboard' },
    load: () => import('./races/races'),
  },
  soup: {
    object: 'Soup bowl',
    name: 'Lunch',
    covers: true,
    ownEntrance: false,
    more: { href: '/dashboard/insulin', label: 'Insulin dashboard' },
    load: () => import('./soup/soup'),
  },
  watch: {
    object: 'Watch',
    name: 'Watch',
    covers: false,
    ownEntrance: true,
    more: { href: '/dashboard/activity', label: 'Activity dashboard' },
    load: () => import('./watch/watch'),
  },
};

export function isStageId(id: string): id is StageId {
  return Object.hasOwn(STAGES, id);
}
