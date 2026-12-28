/* The room's reflections and the shared output of the radio and table. */
import { createSamples } from './samples';

export function gain(destination: AudioNode, level: number) {
  const node = destination.context.createGain();
  node.gain.value = level;
  node.connect(destination);
  return node;
}

export function filter(destination: AudioNode, type: BiquadFilterType, frequency: number, resonance: number) {
  const node = destination.context.createBiquadFilter();
  node.type = type;
  node.frequency.value = frequency;
  node.Q.value = resonance;
  node.connect(destination);
  return node;
}

export function source(destination: AudioNode, buffer: AudioBuffer, time: number, rate = 1, loop = false) {
  const node = destination.context.createBufferSource();
  node.buffer = buffer;
  node.playbackRate.value = rate;
  node.loop = loop;
  node.connect(destination);
  node.start(time);
  return node;
}

export function createMixer(context: AudioContext) {
  // Leave the usual mix alone and round the peaks if many taps coincide.
  const ceiling = context.createWaveShaper();
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) {
    const x = i / 1024 - 1;
    const excess = Math.abs(x) - 0.7;
    curve[i] = excess <= 0 ? x : Math.sign(x) * (0.7 + 0.17 * (1 - Math.exp(-excess / 0.17)));
  }
  ceiling.curve = curve;
  ceiling.connect(context.destination);
  const output = filter(ceiling, 'highpass', 29, 0.67);
  const effects = filter(output, 'lowpass', 5800, 0.61);
  const echo = context.createDelay(0.5);
  echo.delayTime.value = 0.276;
  const room = filter(echo, 'lowpass', 1650, 0.45);
  echo.connect(gain(output, 0.15));
  echo.connect(gain(room, 0.24));
  return { context, output, effects, room, samples: createSamples(context) };
}

export type Mixer = ReturnType<typeof createMixer>;
