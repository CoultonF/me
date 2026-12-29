import type { Light, Outlook } from '../day';
import type { Season } from '../seasons';
import type { Moon, Position } from '../sky';
import type { Box } from '../stage';

/** Everything that stands on the sill or the table and can be asked for by name. A phone shows fewer of them. */
export type ThingName =
  | 'ball'
  | 'books'
  | 'bowl'
  | 'calendar'
  | 'candle'
  | 'cup'
  | 'cutlery'
  | 'dog'
  | 'frame'
  | 'fruit'
  | 'headphones'
  | 'keys'
  | 'laptop'
  | 'machine'
  | 'mat'
  | 'medals'
  | 'napkin'
  | 'notebook'
  | 'plant'
  | 'plate'
  | 'radio'
  | 'snake'
  | 'spoon'
  | 'watch';

/** What Coulton is having at that hour. */
export type Dish = 'cup' | 'bowl' | 'plate';

export type DogPose = 'dog-look' | 'dog-turn' | 'dog-wag' | 'dog-ear' | 'dog-sleep';

/** One moment of the picture. The scene keeps nothing between two of them, except how sharp it can afford to be. */
export interface SceneState {
  /** Epoch seconds for the cars and the freight train. */
  readonly traffic: number;
  /** Hours since midnight, with a fraction. */
  readonly hour: number;
  readonly season: Season;
  /** The window is turning to another season: `mix` runs from 0 to 1. */
  readonly turning: { readonly to: Season; readonly mix: number } | null;
  readonly sun: Position;
  readonly moon: Moon;
  /** The lamp over the table, 0 to 1. */
  readonly lamp: number;
  /** Which way the painter looks, in degrees clockwise from north. */
  readonly azimuth: number;
  /** Seconds the film has run. Drives steam, clouds, snow and flames. */
  readonly seconds: number;
  readonly dish: Dish | null;
  /** 0 to 1 while a dish is put down or taken away. */
  readonly dishShown: number;
  readonly dog: DogPose;
  /** How much a thing lights up, 0 to 1. */
  readonly glow: Readonly<Partial<Record<ThingName, number>>>;
  /** How far the blind is up, 0 to 1. */
  readonly blind: number;
  /** More frames follow right away, so sharpness may be traded for speed. */
  readonly moving: boolean;
  /** Steam over the dish, 0 to 1. */
  readonly steam: number;
  /** Steam from the espresso machine, 0 to 1. */
  readonly brewing: number;
  /** The candle, 0 to 1. */
  readonly flame: number;
  readonly laptopOn: boolean;
  /** 0 to 1. */
  readonly clouds: number;
  readonly weather: { readonly kind: 'snow' | 'rain' | 'leaves'; readonly amount: number } | null;
  /** 0 to 1. */
  readonly rainbow: number;
}

export interface Scene {
  /** Settles once the first picture can be drawn, also when it will have to be drawn without WebGL. */
  readonly ready: Promise<void>;
  /** Fetches the painting of a season. Never fetches twice. */
  prepare(season: Season): Promise<void>;
  /** False while a painting it needs is still on its way. */
  draw(state: SceneState): boolean;
  resize(): void;
  lightIn(state: SceneState): Light;
  /** What is outside in the last picture drawn. Null when there is no such picture. */
  outlook(): Outlook | null;
  /** Where a thing is on the screen, a tight box for its button. Null when this screen has no room for it. */
  boxOf(thing: ThingName, pose?: DogPose): Box | null;
  /** The lower edge of the window, in CSS pixels from the top. */
  readonly sill: number;
  /** How far the view shifts for one degree. */
  readonly pixelsPerDegree: number;
  /** The nearest direction to look in that the painting still covers, in degrees clockwise from north. */
  nearestAzimuth(azimuth: number): number;
  /** The live little pictures: what the watch shows, and the sheet described in small-screens.ts. */
  setWatchFace(face: HTMLCanvasElement): void;
  setSmallScreens(sheet: HTMLCanvasElement): void;
}

export interface SceneOptions {
  /** The height of the strip along the bottom, which the table stays clear of. */
  stripHeight(): number;
  /** Something changed by itself, such as a painting that arrived: the picture needs drawing again. */
  changed(): void;
}
