/* Keeps the little pictures on the table up to date: the calendar, the laptop, the machine's counter and the watch. */
import { freshReading, readingAt, type Reading } from './data/today';
import { createCanvas, loadFont, loadImage } from './dom';
import laptopScreen from './scene/art/laptop-screen.webp?url';
import type { Scene } from './scene/types';
import { createWatchFace, drawSmallScreens, drawWatchFace, type SmallScreens } from './small-screens';

interface Shown extends Pick<SmallScreens, 'day' | 'season' | 'count'> {
  /** The moment the film shows. */
  readonly at: number;
  readonly live: boolean;
  readonly readings: readonly Reading[];
}

/** Paints again what has changed since the last call. */
export type Displays = (shown: Shown) => void;

export function createDisplays(scene: Scene, changed: () => void): Displays {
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

  return ({ at, live, day, season, count, readings }) => {
    const sheetNow = [day, season, count, laptop !== null].join();
    if (sheetNow !== sheetShows) {
      sheetShows = sheetNow;
      drawSmallScreens(sheet, { day, season, count, laptop });
      scene.setSmallScreens(sheet);
    }

    const step = live ? 60 : 300;
    const moment = Math.floor(at / step) * step;
    const glucose = (live ? freshReading(readings, at) : readingAt(readings, moment))?.value ?? null;
    const faceNow = [moment, glucose].join();
    if (faceNow !== faceShows) {
      faceShows = faceNow;
      drawWatchFace(face, moment, glucose);
      scene.setWatchFace(face);
    }
  };
}
