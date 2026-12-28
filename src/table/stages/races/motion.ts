// The swing of the ribbon and the spring that turns the medal over.
import { ease } from '../../math';
import type { Pose } from './medal';

export interface Motion extends Pose {
  velocity: number;
  spin: number;
  target: number;
  enter: number;
  leave: number;
  pass: number;
  age: number;
  peek: boolean;
}

export function startMotion(first: boolean, direction: number): Motion {
  return {
    enter: first ? 0 : 1,
    pass: first ? 1 : 0,
    leave: -1,
    age: 0,
    peek: first,
    angle: first ? -0.085 : direction * 0.125,
    velocity: first ? 0.44 : -direction * 0.66,
    spin: 0,
    twist: 0,
    target: 0,
  };
}

export function advance(motion: Motion, seconds: number, still: boolean, held: boolean, touched: boolean) {
  if (still) {
    motion.enter = motion.pass = 1;
    motion.angle = motion.velocity = motion.spin = 0;
    motion.twist = motion.target;
    motion.peek = false;
  }
  motion.age += seconds;
  if (motion.leave >= 0) motion.leave = Math.min(1, motion.leave + seconds / 0.38);
  else motion.enter = Math.min(1, motion.enter + seconds / 0.61);
  motion.pass = Math.min(1, motion.pass + seconds / 0.54);

  // Tip the medal once as it lands to give a glimpse of the other side.
  const peek =
    motion.peek && !touched && !motion.target && motion.leave < 0 && motion.age > 0.74 && motion.age < 1.16 ? 1.02 : 0;
  if (motion.age > 1.2) motion.peek = false;
  const steps = Math.ceil(seconds * 120);
  for (let j = 0; j < steps; j++) {
    const step = seconds / steps;
    if (!held) {
      motion.velocity -= step * (Math.sin(motion.angle) * 59 + motion.velocity * 5.3);
      motion.angle += step * motion.velocity;
    }
    motion.spin +=
      step * ((motion.target + peek - motion.twist) * (motion.peek ? 92 : 183) - motion.spin * (motion.peek ? 15 : 19));
    motion.twist += motion.spin * step;
  }
  if (!peek && Math.abs(motion.twist - motion.target) + Math.abs(motion.spin) < 0.004) {
    motion.twist = motion.target;
    motion.spin = 0;
  }
  if (!held && Math.abs(motion.angle) + Math.abs(motion.velocity) < 0.002) motion.angle = motion.velocity = 0;
}

export function opening(motion: Motion) {
  const entered = 1 - Math.pow(1 - motion.enter, 3);
  return motion.leave >= 0 ? entered * (1 - ease(motion.leave)) : entered;
}

export function moving(motion: Motion, held: boolean) {
  if (motion.leave >= 0) return motion.leave < 1;
  return (
    motion.enter < 1 ||
    motion.pass < 1 ||
    motion.twist !== motion.target ||
    motion.peek ||
    (!held && (motion.angle !== 0 || motion.velocity !== 0))
  );
}
