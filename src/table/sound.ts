/* The windowsill radio follows the film through one day in four minutes. */
import type { Today, Reading } from './data/today';
import type { SoundName } from './day';
import { createLoop, type Loop } from './loop';
import { clamp } from './math';
import { playEffect, startPump } from './sound/effects';
import { createMixer, type Mixer } from './sound/mixer';
import { startRecord } from './sound/record';
import { BEAT, createScore, STEP, STEPS, type Score } from './sound/score';
import type { Dial } from './time';

export interface Sound {
  readonly musicOn: boolean;
  toggleMusic(): void;
  /** Where the film is, several times a second. The music follows it. */
  follow(at: number, playing: boolean, live: boolean): void;
  /** The day's glucose, which is the melody. */
  setReadings(today: Today): void;
  /** Small sounds of the table. Silent unless the music is on, except the radio's switch. */
  play(name: SoundName, strength?: number): void;
}

function wrap(step: number) {
  return ((step % STEPS) + STEPS) % STEPS;
}

// Let the radio play even with the phone's silent switch on.
function audioSession(on: boolean) {
  try {
    if ('audioSession' in navigator) {
      const session = navigator.audioSession;
      if (session && typeof session === 'object' && 'type' in session) session.type = on ? 'playback' : 'auto';
    }
  } catch {
    // Some browsers expose the setting but do not allow changing it.
  }
}

export function createSound(dial: Dial, onToggle: (on: boolean) => void): Sound {
  let mixer: Mixer | null = null;
  let record: ReturnType<typeof startRecord> | null = null;
  let stopPump: ((time: number) => void) | null = null;
  let scheduler: Loop | undefined;
  let closeTimer = 0;
  let readings: readonly Reading[] = [];
  let score: Score | undefined;
  let position = 0;
  let moving = true;
  let independent = true;
  let seeking = false;
  let next = 0;
  let when = 0;

  function close() {
    clearTimeout(closeTimer);
    document.removeEventListener('visibilitychange', visibilityChanged);
    void mixer?.context.close().catch(() => {});
    mixer = null;
  }

  function closeWhenQuiet() {
    // Let the fade, room reflections and the longest tap finish.
    if (document.hidden) close();
    else closeTimer = window.setTimeout(close, 1700);
  }

  function open() {
    clearTimeout(closeTimer);
    if (!mixer) {
      let context: AudioContext | undefined;
      try {
        context = new AudioContext();
        mixer = createMixer(context);
        document.addEventListener('visibilitychange', visibilityChanged);
      } catch {
        void context?.close().catch(() => {});
        return null;
      }
    }
    if (mixer.context.state !== 'running') void mixer.context.resume().catch(() => {});
    return mixer;
  }

  function silencePump() {
    if (!stopPump || !mixer) return;
    stopPump(mixer.context.currentTime);
    stopPump = null;
  }

  function visibilityChanged() {
    if (!mixer) return;
    if (document.hidden) {
      scheduler?.stop();
      silencePump();
      if (record) void mixer.context.suspend().catch(() => {});
      else close();
    } else if (record) {
      void mixer.context.resume().catch(() => {});
      scheduler?.wake();
    }
  }

  function start(audio: Mixer, time: number, fade: number) {
    record?.fadeOut(time, 0.19);
    record = startRecord(audio, time, fade);
    next = Math.floor(position);
    when = time + 0.015 + (next - position) * BEAT;
    if (when < time || next % 4 !== 0) {
      // Supply a chord immediately even halfway through a bar.
      score ??= createScore(dial, readings);
      record.playBeat(score, next, time + 0.015, undefined, Math.max(0.001, position - next));
      next = wrap(next + 1);
      when += BEAT;
    }
    seeking = false;
  }

  function schedule() {
    if (!record || !mixer || document.hidden) return false;
    const time = mixer.context.currentTime;
    if (seeking && time - record.start < 0.1) return true;
    if (seeking || (!independent && when < time - 0.11)) start(mixer, time, 0.22);
    else if (when < time - 0.11) when = time;
    while (when <= time + 0.2) {
      score ??= createScore(dial, readings);
      record.playBeat(score, next, Math.max(time, when), moving ? undefined : score[Math.floor(position)]);
      next = wrap(next + 1);
      when += BEAT;
    }
    return true;
  }

  function follow(at: number, playing: boolean, live: boolean) {
    if (!Number.isFinite(at)) return;
    const previous = position;
    position = dial.along(at) / STEP;
    if (live !== independent) {
      independent = live;
      seeking = true;
    }
    if (live) {
      moving = true;
      return;
    }
    if (playing && !moving) seeking = true;
    moving = playing;
    if (!record || !mixer || seeking) return;
    if (!moving) {
      if (Math.abs(previous - position) > 0.5) seeking = true;
      return;
    }
    // Nudge the audio clock for small differences. Crossfade on a seek.
    const ahead = (when - mixer.context.currentTime) / BEAT;
    const delta = wrap(position - next + ahead + STEPS / 2) - STEPS / 2;
    if (Math.abs(delta) > 0.35) seeking = true;
    else when -= delta * BEAT * 0.18;
  }

  function toggleMusic() {
    if (record && mixer) {
      scheduler?.stop();
      silencePump();
      record.fadeOut(mixer.context.currentTime, 1);
      record = null;
      audioSession(false);
      closeWhenQuiet();
    } else {
      if (document.hidden) return;
      const audio = open();
      if (!audio) return;
      audioSession(true);
      start(audio, audio.context.currentTime, 2);
      scheduler ??= createLoop(schedule, () => record !== null);
      scheduler.wake();
    }
    onToggle(record !== null);
  }

  function play(name: SoundName, strength = 1) {
    const level = clamp(strength || 0, 0, 1);
    if (!level) {
      if (name === 'pump') silencePump();
      return;
    }
    if (document.hidden || (!record && name !== 'radio')) return;
    const audio = open();
    if (!audio) return;
    const time = audio.context.currentTime;
    if (name === 'pump') stopPump ??= startPump(audio, level, time);
    else playEffect(audio, name, level, time);
    if (!record) closeWhenQuiet();
  }

  return {
    get musicOn() {
      return record !== null;
    },
    toggleMusic,
    follow,
    setReadings(today) {
      dial = today.dial;
      readings = today.readings;
      score = undefined;
    },
    play,
  };
}
