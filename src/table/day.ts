import type { Season } from './seasons';
import type { Rgb, Vec3 } from './math';
import type { Position } from './sky';
import type { TableData } from './data/table-data';
import type { Dial } from './time';

/** The light in the room at the moment the window shows. */
export interface Light {
  /** The sun, or the moon at night. Colours run from 0 to 1. */
  readonly key: Rgb;
  /** How strong that light is, 0 to 1. */
  readonly strength: number;
  /** Where it comes from: x to the right, y up, z into the window. */
  readonly direction: Vec3;
  /** What the sky lends the room. */
  readonly room: Rgb;
  /** The lamp over the table, 0 to 1. */
  readonly lamp: number;
  /** 0 by day, 1 at night. */
  readonly night: number;
  readonly sun: Position;
}

/** What is outside right now, without the room. For close-ups that stand in front of the window. */
export interface Outlook {
  readonly picture: HTMLCanvasElement;
  /** Where the horizon lies in it: 0 at the top, 1 at the bottom. */
  readonly horizon: number;
}

/** The day that plays in the window. */
export interface Film {
  readonly live: boolean;
  readonly playing: boolean;
  /** The moment on screen, in epoch seconds. */
  readonly at: number;
  /** Where it is heading: the same as `at`, unless it is still gliding there. */
  readonly goal: number;
  /** 'drag' follows the finger. 'jump' runs the sun, the moon and the train along to that moment. */
  seek(at: number, how: 'drag' | 'jump'): void;
  toggle(): void;
}

export type SoundName =
  | 'clink'
  | 'drip'
  | 'flip'
  | 'letter'
  | 'lever'
  | 'medal'
  | 'page'
  | 'pet'
  | 'plate'
  | 'pump'
  | 'radio'
  | 'stir'
  | 'tick'
  | 'turn';

export type StageId = 'about' | 'code' | 'dinner' | 'laptop' | 'races' | 'soup' | 'watch';

/** What the table, the window, the strip and the close-ups share. */
export interface Day {
  readonly dial: Dial;
  readonly data: TableData;
  readonly film: Film;
  /** The season in the window. The calendar on the sill turns it. */
  readonly season: Season;
  light(): Light;
  /** Null while the window cannot be painted. */
  outlook(): Outlook | null;
  /** The sun at that hour, on the day the window shows. */
  sunAt(at: number): Position;
  /** Shows another moment in the window, such as a race morning. Null brings the day back. */
  visit(at: number | null): void;
  play(sound: SoundName, strength?: number): void;
  /** The close-up that is open, or null at the table. */
  readonly openStage: StageId | null;
  /** True while a close-up is open or on its way out: as long as it can be seen. */
  isShown(stage: StageId): boolean;
  /** Gives what a close-up shows an address of its own, such as `#races/2024-05-26`. */
  setAddress(stage: StageId, sub: string): void;
}
