/* The wrist rising over the table, turning in the light and dropping away. */
import type { Day } from '../../day';
import { context2d, el, isStill } from '../../dom';
import { createLoop } from '../../loop';
import { clamp, ease } from '../../math';
import { grain, tint } from '../../paint';
import { drawArm } from './arm';
import { sheet } from './drawing';
import { reflection, ridges } from './glass';

const ANGLE = -0.092;

function createPainting(art: HTMLCanvasElement) {
  const g = context2d(art);
  let base: HTMLCanvasElement;
  let size = '';
  let lighting = '';

  function paint(width: number, height: number, scale: number) {
    const ratio = Math.min(2, scale * Math.min(2, window.devicePixelRatio || 1));
    const key = [width, height, ratio].join();
    if (key === size) return;
    size = key;
    const left = Math.min(1430, Math.ceil(width / 2 / scale + 210));
    const top = 422;
    const across = left + Math.min(1020, Math.ceil(width / 2 / scale + 210));
    const down = top + Math.min(804, Math.ceil(height / 2 / scale + 235));
    const paint = sheet(across, down, ratio);
    base = paint.canvas;
    paint.translate(left, top);
    drawArm(paint);
    art.width = base.width;
    art.height = base.height;
    Object.assign(art.style, {
      left: 180 - left + 'px',
      top: 210 - top + 'px',
      width: across + 'px',
      height: down + 'px',
    });
    g.drawImage(base, 0, 0);
    grain(g, art.width, art.height, 0.34);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(base, 0, 0);
    paint.resetTransform();
    paint.clearRect(0, 0, art.width, art.height);
    paint.drawImage(art, 0, 0);
    lighting = '';
  }

  function light(day: Day, crown: HTMLCanvasElement) {
    const light = day.light();
    const key = [...light.room, ...light.key, light.lamp, light.night].map(v => Math.round(v * 36)).join();
    if (key === lighting) return;
    lighting = key;
    g.globalCompositeOperation = 'copy';
    g.drawImage(base, 0, 0);
    tint(g, art.width, art.height, light);
    if (light.night > 0) {
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(28,37,72,' + light.night * 0.21 + ')';
      g.fillRect(0, 0, art.width, art.height);
    }
    crown.style.opacity = String(1 - 0.15 * light.night);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(base, 0, 0);
  }
  return { paint, light };
}

type Movement = { kind: 'rest' } | { kind: 'up'; start: number } | { kind: 'down'; start: number; from: number };

export function createArm(day: Day, scroll: (seconds: number) => boolean) {
  const arm = el('div.arm');
  const art = el('canvas.art', { 'aria-hidden': 'true' });
  arm.appendChild(art);
  const painting = createPainting(art);
  function layer(name: string, width: number, height: number) {
    const g = sheet(width, height);
    g.canvas.className = name;
    g.canvas.setAttribute('aria-hidden', 'true');
    arm.appendChild(g.canvas);
    return g;
  }
  const crown = layer('wheel', 30, 90);
  const face = layer('display', 318, 378);
  const shine = layer('shine', 318, 378);
  const loop = createLoop(draw, () => day.isShown('watch'));
  let width = 0,
    height = 0,
    scale = 1,
    midY = 0;
  let lift = 0,
    tilt = 0,
    target = 0,
    turn = 0;
  let motion: Movement = { kind: 'rest' };
  let hintAt = 0,
    lightUntil = 0,
    nextTint = 0;

  function local(event: PointerEvent) {
    const x = (event.clientX - width * 0.493) / scale;
    const y = (event.clientY - midY) / scale;
    return { x: x * Math.cos(ANGLE) + y * Math.sin(ANGLE) + 159, y: y * Math.cos(ANGLE) - x * Math.sin(ANGLE) + 189 };
  }
  function resize() {
    width = arm.parentElement!.clientWidth;
    height = arm.parentElement!.clientHeight;
    scale = Math.min(0.975, width / 468, height / 598);
    midY = height * 0.594;
    arm.style.left = width * 0.493 - 180 + 'px';
    arm.style.top = midY - 210 + 'px';
    arm.style.setProperty('--touch', Math.ceil(45 / scale) + 'px');
    painting.paint(width, height, scale);
    painting.light(day, crown.canvas);
    pose();
  }
  function pose() {
    const t = 1 - lift;
    const y = t * (height * 0.57 + scale * 660);
    arm.style.transform = `perspective(1400px) translateY(${y}px) rotate(${ANGLE - 0.27 * t}rad) rotateX(${t * 43}deg) rotateY(${t * -27 + tilt * 4}deg) scale(${scale * (1 - t * 0.15)})`;
    arm.style.opacity = String(ease(lift * 4));
    face.canvas.style.opacity = String(ease((lift - 0.52) / 0.44));
    reflection(shine, tilt, lift);
  }
  function draw(seconds: number, now: number) {
    const moving = motion.kind !== 'rest';
    if (motion.kind !== 'rest') {
      const k = clamp((now - motion.start) / (motion.kind === 'up' ? 660 : 420), 0, 1);
      lift = motion.kind === 'up' ? 1 - (1 - k) ** 3 : motion.from * (1 - k * k);
      if (k === 1) motion = { kind: 'rest' };
    }
    if (hintAt && now >= hintAt) {
      const hint = clamp((now - hintAt) / 235, 0, 1);
      turn = ease(hint);
      ridges(crown, turn);
      if (hint === 1) {
        day.play('tick', 0.38);
        hintAt = 0;
      }
    }
    const scrolling = scroll(seconds);
    const tilting = Math.abs(target - tilt) > 0.001;
    if (tilting) tilt += (target - tilt) * Math.min(1, seconds * 17);
    if (moving || tilting) pose();
    if (lightUntil && now >= nextTint) {
      painting.light(day, crown.canvas);
      nextTint = now + 55;
      if (now >= lightUntil) lightUntil = 0;
    }
    return !!(motion.kind !== 'rest' || tilting || hintAt || lightUntil || scrolling);
  }

  function visit(at: number | null) {
    day.visit(at);
    if (isStill()) painting.light(day, crown.canvas);
    else {
      lightUntil = performance.now() + 1150;
      nextTint = 0;
      loop.wake();
    }
  }
  function open() {
    lift = isStill() ? 1 : 0;
    tilt = target = turn = 0;
    resize();
    ridges(crown, turn);
    const start = performance.now();
    motion = isStill() ? { kind: 'rest' } : { kind: 'up', start };
    hintAt = isStill() ? 0 : start + 925;
    if (!isStill()) loop.wake();
  }
  function close(now: boolean) {
    hintAt = lightUntil = target = 0;
    loop.stop();
    if (now || isStill()) {
      motion = { kind: 'rest' };
      return 0;
    }
    motion = { kind: 'down', start: performance.now(), from: lift };
    loop.wake();
    return 420;
  }
  function tick(delta: number) {
    day.play('tick', 0.44);
    if (!isStill()) {
      turn += delta;
      ridges(crown, turn);
    }
  }
  function lean(x: number) {
    if (isStill()) return;
    target = clamp((x - 159) / 160, -1, 1);
    loop.wake();
  }
  return {
    arm,
    face,
    local,
    resize,
    visit,
    open,
    close,
    tick,
    lean,
    wake: loop.wake,
    cancelHint() {
      hintAt = 0;
    },
  };
}
