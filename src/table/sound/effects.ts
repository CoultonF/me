/* Small resonant objects on the table and the pump's steady hum. */
import type { SoundName } from '../day';
import { filter, gain, source, type Mixer } from './mixer';
import { hz } from './samples';

export function startPump({ context, effects, samples }: Mixer, strength: number, time: number) {
  const volume = gain(effects, 0);
  function motor(frequency: number, level: number) {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency;
    oscillator.connect(gain(volume, level));
    oscillator.start(time);
    return oscillator;
  }
  const buzz = motor(60, 0.036);
  const hum = motor(120.4, 0.026);
  const air = source(filter(gain(volume, 0.13), 'bandpass', 735, 1.33), samples.air, time, 0.91, true);
  volume.gain.setTargetAtTime(strength, time, 0.042);
  return (end: number) => {
    volume.gain.setTargetAtTime(0, end, 0.029);
    for (const part of [buzz, hum, air]) part.stop(end + 0.26);
  };
}

export function playEffect(
  { context, effects, samples }: Mixer,
  name: Exclude<SoundName, 'pump'>,
  strength: number,
  time: number,
) {
  const destination = gain(effects, strength);

  function tone(
    at: number,
    frequency: number,
    level: number,
    attack: number,
    length: number,
    bend?: number,
    sustain?: number,
  ) {
    const volume = gain(destination, 0);
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency;
    if (bend) {
      oscillator.frequency.setValueAtTime(frequency, at);
      oscillator.frequency.exponentialRampToValueAtTime(bend, at + Math.min(length * 0.78, 0.31));
    }
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(level, at + attack);
    if (sustain) volume.gain.linearRampToValueAtTime(level * 0.87, at + sustain);
    volume.gain.exponentialRampToValueAtTime(0.00001, at + length);
    volume.gain.linearRampToValueAtTime(0, at + length + 0.01);
    oscillator.connect(volume);
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  }

  function rub(at: number, from: number, to: number, level: number, attack: number, length: number, resonance = 0.8) {
    const volume = gain(destination, 0);
    const band = filter(volume, 'bandpass', from, resonance);
    band.frequency.setValueAtTime(from, at);
    band.frequency.exponentialRampToValueAtTime(to, at + length);
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(level, at + attack);
    volume.gain.linearRampToValueAtTime(0, at + length);
    source(band, samples.air, at, 1, true).stop(at + length + 0.01);
  }

  function hit(delay: number, frequency: number, level: number, duration: number) {
    const at = time + delay;
    tone(at, frequency, level, 0.002, duration);
    tone(at, frequency * 1.58, level * 0.53, 0.001, duration * 0.69);
    tone(at, frequency * 2.72, level * 0.33, 0.001, duration * 0.41);
    rub(at, 2950, 1060, level * 1.3, 0.002, 0.03);
  }

  switch (name) {
    case 'clink':
      hit(0, 1257, 0.105, 0.64);
      hit(0.046, 1710, 0.048, 0.39);
      break;
    case 'stir':
      rub(time, 560, 1700, 0.113, 0.11, 0.31);
      rub(time + 0.19, 1160, 390, 0.119, 0.09, 0.36);
      hit(0.06, 1150, 0.031, 0.21);
      hit(0.36, 1420, 0.043, 0.24);
      break;
    case 'letter':
      tone(time, 370, 0.085, 0.008, 0.156, 925);
      rub(time, 1030, 1900, 0.061, 0.012, 0.096);
      break;
    case 'lever':
      hit(0, 356, 0.096, 0.179);
      rub(time, 710, 180, 0.208, 0.07, 0.19);
      hit(0.147, 167, 0.12, 0.245);
      break;
    case 'drip':
      tone(time, 735, 0.102, 0.003, 0.21, 1530);
      tone(time + 0.041, 427, 0.039, 0.006, 0.19, 582);
      break;
    case 'plate':
      rub(time, 670, 280, 0.173, 0.041, 0.135);
      hit(0.063, 207, 0.111, 0.253);
      hit(0.085, 845, 0.069, 0.5);
      break;
    case 'turn':
      rub(time, 227, 534, 0.138, 0.135, 0.526);
      for (let j = 0; j < 5; j++) hit(0.018 * j * j + 0.026 * j, 324 - j * 17, 0.047 - 0.006 * j, 0.086);
      break;
    case 'medal': {
      const frequency = hz([72, 75, 77, 79, 82, 84][Math.round(strength * 5)]!);
      hit(0, frequency, 0.092, 1.54);
      tone(time + 0.006, frequency * 1.006, 0.04, 0.014, 1.2);
      break;
    }
    case 'flip':
      rub(time, 820, 3690, 0.123, 0.083, 0.174);
      hit(0.13, 321, 0.09, 0.124);
      break;
    case 'tick':
      hit(0, 2240, 0.074, 0.059);
      break;
    case 'page':
      rub(time, 880, 3460, 0.097, 0.103, 0.225);
      rub(time + 0.149, 2600, 590, 0.135, 0.056, 0.217);
      break;
    case 'radio':
      hit(0, 624, 0.12, 0.117);
      hit(0.035, 281, 0.122, 0.146);
      break;
    case 'pet':
      rub(time, 490, 184, 0.198, 0.18, 1.13, 1.8);
      rub(time + 0.07, 1570, 463, 0.056, 0.096, 0.72);
      tone(time + 0.07, 146, 0.056, 0.12, 0.93, 91, 0.29);
      tone(time + 0.075, 292, 0.021, 0.1, 0.73, 182, 0.22);
      break;
  }
}
