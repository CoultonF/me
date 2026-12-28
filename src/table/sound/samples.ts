/* The radio's instruments, the dust on the record and the air behind the sounds of the table. */
const RATE = 24000;
const TAU = 2 * Math.PI;
const { sin, exp } = Math;

export function hz(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

export function createSamples(context: BaseAudioContext) {
  function sample(seconds: number, wave: (time: number) => number) {
    const buffer = context.createBuffer(1, Math.round(seconds * RATE), RATE);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = wave(i / RATE) * Math.min(1, i / 20, (data.length - 1 - i) / 320);
    }
    return buffer;
  }

  let seed = 415;
  function noise() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }

  // A felt hammer, a tine that relaxes into tune and a much shorter bell.
  function piano(note: number) {
    const frequency = hz(note);
    return sample(note === 54 ? 5.6 : 4.3, t => {
      const phase = TAU * frequency * t;
      const edge = exp(-5 * t);
      return (
        (1 - exp(-90 * t)) *
        exp(-0.55 * t) *
        (sin(phase + (0.11 + 0.55 * edge) * sin(2 * phase)) +
          0.23 * sin(2.002 * phase) * exp(-1.4 * t) +
          0.09 * sin(phase * 6.94) * edge +
          0.028 * noise() * exp(-95 * t))
      );
    });
  }

  let soft = 0;
  let last = 0;
  let dust = 0;
  return {
    54: piano(54),
    66: piano(66),
    78: piano(78),
    bass: sample(5.7, t => {
      const phase = TAU * hz(38) * t + 0.31 * (1 - exp(-33 * t));
      return (
        (1 - exp(-120 * t)) *
        exp(-0.88 * t) *
        (sin(phase) +
          0.48 * sin(2 * phase) * exp(-0.57 * t) +
          0.24 * sin(3.01 * phase) * exp(-2 * t) +
          0.1 * sin(5 * phase) * exp(-6 * t) +
          0.08 * noise() * exp(-65 * t))
      );
    }),
    kick: sample(
      0.59,
      t => exp(-10 * t) * (sin(TAU * (49 * t + 1.96 * (1 - exp(-36 * t)))) + 0.07 * noise() * exp(-90 * t)),
    ),
    brush: sample(0.43, t => {
      soft += 0.42 * (noise() - soft);
      return (1 - exp(-60 * t)) * exp(-13 * t) * (soft + 0.29 * sin(1180 * t) * exp(-14 * t));
    }),
    hat: sample(0.21, t => {
      const next = noise();
      const high = next - last;
      last = next;
      return high * exp(-29 * t);
    }),
    dust: sample(6, () => {
      dust *= 0.88;
      if (noise() > 0.99976) dust += noise();
      return noise() * (0.048 + dust);
    }),
    air: sample(2, noise),
  };
}
