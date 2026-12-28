/* What goes on in the room while the day passes: the dish on the mat, the dog, the candle, the laptop. */
import type { Today } from './data/today';
import { isStill } from './dom';
import { ease, lerp, smooth } from './math';
import type { Dish, DogPose, SceneState } from './scene/types';
import { hourOf } from './time';

type MealHours = Record<keyof Today['meals'], number>;

const USUAL_HOURS: MealHours = { coffee: 7.5, lunch: 12, dinner: 18.5 };
const TABLE_CLEARED = 22.3;
const DOG_SLEEPS = { from: 22.75, to: 6.4 };
const LAPTOP_SLEEPS = { from: 22.6, to: 6.7 };

/** For times that run past midnight. */
function isWithin(hour: number, { from, to }: { from: number; to: number }): boolean {
  return hour > from || hour < to;
}

function dishAt(hour: number, { coffee, lunch, dinner }: MealHours): Dish | null {
  if (hour < coffee || hour >= Math.max(TABLE_CLEARED, dinner + 1)) return null;
  if (hour >= dinner) return 'plate';
  return hour >= lunch ? 'bowl' : 'cup';
}

function steamAt(hour: number, dish: Dish | null, { coffee, lunch, dinner }: MealHours): number {
  switch (dish) {
    case 'cup':
      return 1 - smooth(coffee, coffee + 3, hour);
    case 'bowl':
      return lerp(1, 0.35, smooth(lunch, dinner, hour));
    case 'plate':
      return 1 - smooth(dinner, dinner + 1.4, hour);
    case null:
      return 0;
  }
}

function brewingAt(hour: number, { coffee }: MealHours): number {
  const isBrewing = hour > coffee - 0.35 && hour < coffee + 0.5;
  return isBrewing ? 1 - Math.abs(hour - coffee) / 0.6 : 0;
}

export interface RoomTime {
  /** The hour of the film, which the meals go by. */
  readonly hour: number;
  /** The hour in the window, which the dog goes by. It is another one while a close-up shows a race morning. */
  readonly hourOutside: number;
  /** Seconds the film has run. They stand still while it is paused. */
  readonly seconds: number;
  /** The lamp over the table, 0 to 1. */
  readonly lamp: number;
}

export type RoomLook = Pick<SceneState, 'dish' | 'dishShown' | 'dog' | 'steam' | 'brewing' | 'flame' | 'laptopOn'>;

export interface Room {
  look(): RoomLook;
  /** Moves on to another moment. True while something is on its way. */
  step(seconds: number, time: RoomTime): boolean;
  /** Until the day's data is here, everybody eats at the usual hours. */
  setMeals(meals: Today['meals']): void;
  pet(): void;
  toggleCandle(): void;
}

/** The dog looks out of the window, twitches an ear now and then, and turns round when it is petted. */
function createDog() {
  let sincePetted = Infinity;
  let nextTwitch = 11;

  return {
    pet() {
      sincePetted = 0;
    },
    get isBusy() {
      return sincePetted < 3.7;
    },
    step(seconds: number, { hourOutside, seconds: filmSeconds }: RoomTime): DogPose {
      const since = sincePetted;
      sincePetted += seconds;
      if (isWithin(hourOutside, DOG_SLEEPS)) return 'dog-sleep';
      if (since < 0.22) return 'dog-ear';
      if (since < 2.1) return 'dog-turn';
      if (since < 3.6) return Math.floor((since - 2.1) / 0.17) % 2 ? 'dog-wag' : 'dog-look';
      if (filmSeconds > nextTwitch + 0.42) nextTwitch = filmSeconds + 7 + ((filmSeconds * 7.3) % 9);
      return filmSeconds > nextTwitch ? 'dog-ear' : 'dog-look';
    },
  };
}

export function createRoom(): Room {
  const dog = createDog();
  let pose: DogPose = 'dog-look';
  let meals = USUAL_HOURS;
  /** Undefined until the first look at the clock. */
  let dish: Dish | null | undefined;
  /** 0 to 1 while a dish is put down or taken away. */
  let shown = 1;
  /** Null while the candle goes by the lamp. */
  let candle: boolean | null = null;
  let time: RoomTime = { hour: 12, hourOutside: 12, seconds: 0, lamp: 0 };

  /** One dish is taken away before the next one comes. */
  function serve(seconds: number): boolean {
    const wanted = dishAt(time.hour, meals);
    if (dish === undefined || isStill()) {
      dish = wanted;
      shown = 1;
      return false;
    }
    if (dish !== wanted) {
      shown = dish ? Math.max(0, shown - seconds / 0.3) : 0;
      if (shown === 0) dish = wanted;
      return true;
    }
    if (shown === 1) return false;
    shown = Math.min(1, shown + seconds / 0.55);
    return true;
  }

  function flameNow(): number {
    const size = candle === null ? smooth(0.12, 0.5, time.lamp) : Number(candle);
    return size * (0.93 + 0.07 * Math.sin(time.seconds * 9.1) * Math.sin(time.seconds * 5.3));
  }

  return {
    look() {
      const { hour } = time;
      const served = dish ?? null;
      return {
        dish: served,
        dishShown: ease(shown),
        dog: pose,
        steam: steamAt(hour, served, meals),
        brewing: brewingAt(hour, meals),
        flame: flameNow(),
        laptopOn: !isWithin(hour, LAPTOP_SLEEPS),
      };
    },
    step(seconds, now) {
      time = now;
      const isDogBusy = dog.isBusy;
      pose = dog.step(seconds, now);
      return serve(seconds) || isDogBusy;
    },
    setMeals({ coffee, lunch, dinner }) {
      meals = { coffee: hourOf(coffee.at), lunch: hourOf(lunch.at), dinner: hourOf(dinner.at) };
    },
    pet: dog.pet,
    toggleCandle() {
      candle = !(candle ?? time.lamp > 0.1);
    },
  };
}
