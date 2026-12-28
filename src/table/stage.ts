import type { Day } from './day';
import type { Dial } from './time';

/** Where something lies on the screen, in CSS pixels. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A close-up: what an object on the table opens into. */
export interface Stage {
  /** A dish is made again before opening if its day has changed. */
  readonly snapshot?: Dial;
  dispose?(): void;
  /** A minute passed or new readings arrived while open. */
  tick?(): void;
  /** Fills the close-up. Runs once, before the first `open`, with the element already laid out but not visible. */
  mount(root: HTMLElement): void;
  /**
   * Shows it, laid out for the window as it is now. `from` is where its object lies on the table. `sub` is the part of
   * the address after the slash, or ''.
   */
  open(options: { from: Box | null; sub: string }): void;
  /** Stops everything that runs. Returns the milliseconds its own way out takes, or 0. `now` means: no way out. */
  close(now: boolean): number;
  /** The window has another size. Only called while it can be seen. */
  resize(): void;
  /** True when it used the key. Escape and Tab are taken care of. */
  key(event: KeyboardEvent): boolean;
  /** The address changed while it was open. */
  route?(sub: string): void;
  /** Back was pressed. True when that only closed something inside the close-up. */
  back?(): boolean;
  /** Its object may have moved since it was opened: this is where it goes back to. */
  home?(box: Box): void;
}

/** What the module of a close-up exports. The promise settles once its data and pictures are ready to draw. */
export interface StageModule {
  createStage(day: Day): Promise<Stage>;
}
