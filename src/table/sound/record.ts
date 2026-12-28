/* A turn of the record, with a little wow and flutter and room to fade into another turn. */
import { clamp } from '../math';
import { filter, gain, source, type Mixer } from './mixer';
import { hz } from './samples';
import { BEAT, voicing, type Score } from './score';

const TOUCH = [1, 0.79, 0.85, 0.93];

export function startRecord({ context, output, room, samples }: Mixer, start: number, fade: number) {
  const master = gain(gain(output, 1.15), 0);
  master.connect(room);
  master.gain.setValueAtTime(0, start);
  master.gain.linearRampToValueAtTime(1, start + fade);
  const drums = filter(master, 'lowpass', 3200, 0.58);
  const tape = context.createDelay(0.05);
  tape.delayTime.value = 0.009;
  tape.connect(drums);
  const band = gain(tape, 1);

  // A seek can leave both long notes and the next beat in flight.
  const sources = new Set<AudioScheduledSourceNode>();
  function track(node: AudioScheduledSourceNode) {
    sources.add(node);
    node.onended = () => sources.delete(node);
  }
  function motor(frequency: number, depth: number) {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency;
    const amount = context.createGain();
    amount.gain.value = depth;
    amount.connect(tape.delayTime);
    oscillator.connect(amount);
    oscillator.start(start);
    track(oscillator);
  }
  motor(0.325, 0.00165);
  motor(5.45, 0.000081);
  track(source(gain(drums, 0.032), samples.dust, start, 1, true));

  function fadeOut(time: number, duration: number) {
    const level = clamp((time - start) / fade, 0, 1);
    master.gain.cancelScheduledValues(time);
    master.gain.setValueAtTime(level, time);
    master.gain.linearRampToValueAtTime(0, time + duration);
    for (const node of sources) node.stop(time + duration + 0.01);
  }

  function key(time: number, note: number, level: number, duration: number, bass = false) {
    const base = note < 61 ? 54 : note < 73 ? 66 : 78;
    const volume = gain(band, level);
    const end = time + duration;
    const buffer = bass ? samples.bass : samples[base];
    const sound = source(volume, buffer, time, hz(note) / hz(bass ? 38 : base));
    volume.gain.setValueAtTime(level, end - Math.min(duration * 0.57, bass ? 0.19 : 0.31));
    volume.gain.linearRampToValueAtTime(0, end);
    sound.stop(end + 0.005);
    track(sound);
  }

  function kit(time: number, sound: 'kick' | 'brush' | 'hat', level: number, rate = 1) {
    track(source(gain(drums, level), samples[sound], time, rate));
  }

  function rhythm(time: number, phase: number, { full, hour }: Score[number]) {
    const position = phase % 4;
    const level = full ? 1 : hour >= 20 ? 0.58 : 0.8;
    if (position === 0 || (position === 2 && (full || phase === 2))) {
      kit(time, 'kick', 0.154 * level);
      band.gain.setValueAtTime(1, time);
      band.gain.linearRampToValueAtTime(1 - 0.28 * level, time + 0.019);
      band.gain.setTargetAtTime(1, time + 0.019, 0.093);
    }
    if (position % 2) kit(time + 0.032, 'brush', 0.126 * level, phase === 3 ? 0.9 : 1);
    if (full || position % 2 === 0) kit(time + 0.005, 'hat', 0.031 * level, 0.94);
    if (full || phase % 3) kit(time + BEAT * 0.575, 'hat', 0.021 * level, 1.09);
    if (hour >= 7 && hour < 10 && phase === 7) kit(time + BEAT * 0.56, 'brush', 0.054, 0.72);
  }

  function playBeat(score: Score, index: number, time: number, paused?: Score[number], pickup = 0) {
    const step = score[index]!;
    const mood = paused ?? step;
    const { deep, full, night } = mood;
    const { keys, bass } = paused ? voicing(index, night) : step.chord;
    const position = index % 4;
    const phase = index % 8;
    const left = (4 - position - pickup) * BEAT - 0.055;
    if (left < 0.12) return;
    if (position === 0 || pickup) {
      drums.frequency.setTargetAtTime(mood.colour, time, 0.56);
      keys.forEach((note, finger) => {
        const delay = finger * 0.014 + 0.004 * Math.sin(index + finger);
        key(time + 0.01 + delay, note, (deep ? 0.085 : 0.079) * TOUCH[finger]!, left - 0.01 - delay);
      });
      key(time, bass, deep ? 0.119 : 0.143, night ? left : Math.min(left, BEAT * 1.91), true);
    } else if (!night && position === 2) {
      const late = phase === 6 && full ? 0.57 * BEAT : 0;
      key(time + late, bass + (phase === 2 ? 7 : 0), 0.104, left - late, true);
      if (full || phase === 6) {
        for (const finger of [1, 3]) {
          key(time + 0.58 * BEAT + 0.013 * finger, keys[finger]!, 0.047, BEAT * 0.83);
        }
      }
    }
    if (pickup) return;
    if (!paused && step.note !== null) {
      let hold = 1;
      while (hold < 4 - position && score[index + hold]!.note === null) hold++;
      const length = Math.min(hold - 0.06, deep ? 2.65 : phase % 3 === 0 ? 1.24 : 2.1);
      const level = (deep ? 0.069 : 0.098) * (1 + 0.09 * Math.sin(index));
      key(time + step.offset * BEAT, step.note, level, (length - step.offset) * BEAT);
    }
    if (!night) rhythm(time, phase, mood);
  }

  return { start, playBeat, fadeOut };
}
