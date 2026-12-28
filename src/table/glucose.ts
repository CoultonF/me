/** Under 3.9 mmol/L is low, over 10 is high. */
export type Tone = 'low' | 'in' | 'high';

export const RANGE = { low: 3.9, high: 10 } as const;

export const TONE_COLOURS: Record<Tone, string> = { low: '#d0342c', in: '#4f9a5b', high: '#e39a26' };

export function toneOf(value: number): Tone {
  return value < RANGE.low ? 'low' : value > RANGE.high ? 'high' : 'in';
}

export interface Trend {
  readonly words: string;
  /** How far an arrow to the right turns clockwise, in degrees: -90 points up. */
  readonly turn: number;
}

/** By the names the sensor uses. */
const TRENDS: Record<string, Trend> = {
  rapidRise: { words: 'rising quickly', turn: -90 },
  moderateRise: { words: 'rising', turn: -90 },
  slowRise: { words: 'rising slowly', turn: -45 },
  constant: { words: 'steady', turn: 0 },
  slowFall: { words: 'falling slowly', turn: 45 },
  moderateFall: { words: 'falling', turn: 90 },
  rapidFall: { words: 'falling quickly', turn: 90 },
};

/** Null when the sensor gave none, or one that is not known here. */
export function trendOf(name: string | null): Trend | null {
  return (name && TRENDS[name]) || null;
}
