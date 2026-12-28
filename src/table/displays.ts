/* Keeps the little pictures on the table up to date: the calendar, the laptop, the machine's counter and the watch. */
import { readingAt, type Reading } from './data/today';
import { createCanvas, loadFont, loadImage } from './dom';
import laptopScreen from './scene/art/laptop-screen.webp?url';
import type { Scene } from './scene/types';
import { createWatchFace, drawSmallScreens, drawWatchFace, type SmallScreens } from './small-screens';
import type { Dial } from './time';

interface Shown extends Pick<SmallScreens, 'day' | 'season' | 'count'> {
  /** The moment the film shows. */
  readonly at: number;
  readonly readings: readonly Reading[];
}

/** Paints again what has changed since the last call. */
export type Displays = (shown: Shown) => void;

/** The watch moves on five minutes at a time, as the glucose sensor does. */
const STEP = 300;

export function createDisplays(scene: Scene, dial: Dial, changed: () => void): Displays {
  const sheet = createCanvas(1024, 512);
  const face = createWatchFace();
  let laptop: HTMLImageElement | null = null;
  let sheetShows = '';
  let faceShows = '';

  void loadImage(laptopScreen).then(
    image => {
      laptop = image;
      changed();
    },
    () => {},
  );
  void Promise.all(['700', '800'].map(weight => loadFont(`${weight} 100px Rubik`))).then(() => {
    sheetShows = faceShows = '';
    changed();
  });

  return ({ at, day, season, count, readings }) => {
    const sheetNow = [day, season, count, laptop !== null].join();
    if (sheetNow !== sheetShows) {
      sheetShows = sheetNow;
      drawSmallScreens(sheet, { day, season, count, laptop });
      scene.setSmallScreens(sheet);
    }

    const isNow = Math.abs(at - dial.now) < STEP;
    const moment = isNow ? dial.now : Math.floor(at / STEP) * STEP;
    const glucose = readingAt(readings, moment)?.value ?? null;
    const faceNow = [moment, glucose].join();
    if (faceNow !== faceShows) {
      faceShows = faceNow;
      drawWatchFace(face, moment, glucose);
      scene.setWatchFace(face);
    }
  };
}
