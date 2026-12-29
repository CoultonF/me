/* One five-minute step of the day per beat, with the sensor playing the right hand. */
import type { Reading } from '../data/today';
import { DAY, hourOf, type Dial } from '../time';

export const STEP = 300;
export const STEPS = DAY / STEP;
export const BEAT = 60 / 72;

const E_FLAT = [55, 58, 60, 63, 65];
const A_FLAT = [56, 58, 60, 63, 65];
const B_FLAT = [55, 58, 60, 62, 65];

const chords = {
  A: { bass: 32, keys: [51, 53, 58, 60], scale: A_FLAT },
  G: { bass: 43, keys: [50, 53, 58, 60], scale: B_FLAT },
  C: { bass: 36, keys: [51, 55, 58, 65], scale: E_FLAT },
  E: { bass: 39, keys: [53, 55, 60, 63], scale: E_FLAT },
  F: { bass: 41, keys: [51, 56, 58, 60], scale: A_FLAT },
  B: { bass: 34, keys: [50, 55, 60, 65], scale: B_FLAT },
};
const { A, G, C, E, F, B } = chords;
const DAYTIME = [A, G, C, E, F, G, A, B];
const NIGHT = [C, E, F, A, C, B, G, C];

// Eight beats each. + falls just behind the beat and / on the swung eighth.
const PHRASES = ['.+./+..+', '+./..+..', '/+.+..+.', '..+/+./.', '+..+./+.', './+..+./'];
const LATE = ['.+.../..', '+..+..+.'];
const DEEP = ['..+.....', '..../..+', '.+...+..'];
const ANSWER = [5, 4, 5, 3, 5, 6, 4, 3];

export function voicing(index: number, night: boolean) {
  return (night ? NIGHT : DAYTIME)[Math.floor(index / 4) % 8]!;
}

function pitch(value: number, bar: number, scale: number[]) {
  const raw = Math.round((value - 7.5) * 1.25) + ANSWER[bar % 8]!;
  // Turn round at either end of the keyboard so even a high stretch keeps its contour.
  const degree = 12 - Math.abs((Math.abs(raw) % 24) - 12);
  return scale[degree % 5]! + 12 * Math.floor(degree / 5);
}

export function createScore(dial: Dial, readings: readonly Reading[]) {
  const values = new Array<number | undefined>(STEPS);
  // Readings arrive oldest first. Keep the last one in each step.
  for (const { at, value } of readings) {
    // Keep the beat on the same hour when the day's readings change.
    const index = Math.floor(dial.along(at) / STEP);
    values[index] = value;
  }
  return Array.from({ length: STEPS }, (_, index) => {
    const hour = hourOf(dial.at(index * STEP));
    const night = hour >= 23 || hour < 7;
    const deep = hour < 6;
    const full = hour >= 10 && hour < 17;
    const chord = voicing(index, night);
    const rhythm = deep ? DEEP : night ? LATE : PHRASES;
    const mark = rhythm[Math.floor(index / 8) % rhythm.length]![index % 8];
    const value = values[index];
    return {
      hour,
      night,
      deep,
      full,
      chord,
      note: mark === '.' || value === undefined ? null : pitch(value, Math.floor(index / 4), chord.scale),
      offset: mark === '/' ? 0.575 : 0.036 + 0.012 * Math.sin(index * 5),
      colour: deep ? 1650 : night ? 2400 : full ? 5400 : hour >= 17 ? 3300 : 4250,
    };
  });
}

export type Score = ReturnType<typeof createScore>;
