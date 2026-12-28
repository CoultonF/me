/* The moving paper figures, the flag at now and the glucose balloon. */
import type { Day } from '../day';
import { isFresh, readingAt, type Today } from '../data/today';
import { isStill } from '../dom';
import { TONE_COLOURS, toneOf } from '../glucose';
import { clamp, ease, lerp } from '../math';
import { clearShadow, setShadow } from '../paint';
import { DAY, clock } from '../time';
import type { Controls } from './controls';
import type { landscape } from './landscape';
import { brushes, type Layout } from './paper';
import type { Ridge } from './ridge';
import { walkers } from './walkers';
import { falling } from './weather';

interface Motion {
  phase: number;
  elapsed: number;
  position?: number;
  pup?: { x: number; y: number };
  rise?: number;
  held?: number;
  side?: number;
}

export function createWalk(
  day: Day,
  ui: Controls,
  layout: Layout,
  { ground }: Ridge,
  g: CanvasRenderingContext2D,
  trail: HTMLCanvasElement,
  { sun, flakes, colour }: ReturnType<typeof landscape>,
  today: Today | null,
  motion: Motion,
) {
  const { scale, ratio, pad, badge, width: w, height: h, xAt } = layout;
  const { tag } = ui;
  const { line, poly, oval } = brushes(g);
  const drawWalkers = walkers(g, layout, day.season);
  const snap = (v: number) => Math.round(v * ratio) / ratio;
  const cream = '#fff9e9';
  const dial = today?.dial ?? day.dial;
  let climbing = false;
  let fresh = false;
  function pennant(walker: number, y: number, dir: number, dt: number) {
    const s = scale;
    const home = xAt(dial.now);
    const held = Number(fresh);
    if (motion.held === undefined || isStill()) motion.held = held;
    motion.held = lerp(motion.held, held, 1 - Math.exp(-dt * 10));
    const k = motion.held;
    if (day.film.live && !fresh && k < 0.01) return;
    if (fresh || !motion.side) motion.side = dir;
    const side = motion.side;
    const x = clamp(lerp(home, (fresh ? walker : home) - side * 9 * s, k), 2 * s, w - 2 * s);
    // Near 4 AM the cloth folds back over the pole to stay on the paper.
    const room = (side > 0 ? x : w - x) / s;
    const width = room < 14 ? -0.77 : Math.min(1, (room - 1) / 18);
    g.save();
    if (day.film.live && !fresh) g.globalAlpha = k;
    g.translate(x, lerp(ground(home), fresh ? y : ground(x), k));
    g.scale(side * s * width, Math.min(s, h / 115));
    line('#5c402a', 1.6, [0, 2, -3, -34]);
    line('#fff3b6', 0.85, [-0.5, 1, -3.5, -34]);
    g.translate(-3, -11);
    setShadow(g, { ratio, blur: 1, x: 1, y: 1 });
    poly('#d63832', [0, -22, -6, -23, -15, -21, -11, -17, -15, -13, -7, -15, 0, -14]);
    clearShadow(g);
    line('#ffb666', 1, [0, -22, -6, -23, -15, -21]);
    oval('#ffd161', 0, -23, 1.4);
    g.restore();
  }
  function balloon(
    x: number,
    y: number,
    v: number | null,
    dir: number,
    walk: number,
    t: number,
    dt: number,
    dark: boolean,
  ) {
    const s = scale,
      r = 18 * s,
      tone = v === null || (day.film.live && !fresh) ? null : toneOf(v),
      c = tone ? TONE_COLOURS[tone] : '#969ca4',
      gap = r + badge / 2 + 6;
    const bx = clamp(x + dir * 17 * s + Math.sin(t * 2) * walk * 2 * s, r + 2, w - r - 2);
    const lift = fresh ? 10 * ease((26 - Math.min(x, w - x) / s) / 10) : 0;
    let by = y - (52 + lift) * s + Math.cos(t * 3) * walk * s;
    const low = y - 44 * s;
    let above = Infinity,
      below = -Infinity;
    ui.discs.forEach(disc => {
      const cy = disc.y - (disc.button.hasAttribute('aria-current') ? 9 : 0),
        dx = Math.abs(bx - disc.x);
      if (dx >= gap + 16 * s) return;
      // the last few pixels on either side ease in, so that it climbs instead of jumping
      const k = dx < gap ? Math.sqrt(gap * gap - dx * dx) : 0,
        near = ease((gap + 16 * s - dx) / (16 * s));
      if (dx < gap) {
        above = Math.min(above, (ui.moving ? disc.y - 9 : cy) - k);
        below = Math.max(below, (ui.moving ? disc.y : cy) + k);
      }
      if (by >= cy + k) return;
      by = cy + k <= low ? lerp(by, cy + k, near) : Math.min(by, lerp(by, cy - Math.max(k, gap * 0.55), near));
    });
    by = Math.max(by, r + 3 - pad);
    let rise = motion.rise;
    if (rise === undefined || isStill()) rise = by - y;
    else rise = lerp(rise, by - y, 1 - Math.exp(-dt * 7));
    motion.rise = rise;
    climbing = Math.abs(by - y - rise) > 0.3;
    const target = by;
    by = Math.max(r + 3 - pad, y + rise);
    // During a fast scrub the string trails the boots, but the number must stay clear.
    if (by > above && by < below) by = target >= below && below <= low ? below : above;
    if (fresh) {
      const still = isStill();
      const k = 1 - (1 - (t % 2.4) / 2.4) ** 2;
      g.beginPath();
      g.arc(bx, by, r + s * (still ? 4 : k * 10), 0, Math.PI * 2);
      g.lineWidth = s * (still ? 1.5 : lerp(2, 0.6, k));
      g.strokeStyle = c;
      g.globalAlpha = still ? 0.5 : 0.6 * (1 - k);
      g.stroke();
      g.globalAlpha = 1;
    }
    g.beginPath();
    g.moveTo(x + dir * 5 * s, y - 12 * s);
    g.quadraticCurveTo(x + dir * 11 * s, Math.min(y - 26 * s, (by + r + y - 12 * s) / 2 + 6 * s), bx, by + r);
    g.strokeStyle = dark ? '#fff5d4' : '#172237';
    g.lineWidth = 1 * s;
    g.stroke();
    poly(c, [bx, by + r - 2, bx + 3 * s, by + r + 4 * s, bx - 3 * s, by + r + 4 * s]);
    setShadow(g, { ratio, blur: 3, x: 1, y: 2 });
    oval(cream, bx, by, r + 0.9, r + 1.6);
    clearShadow(g);
    oval(c, bx, by, r - 0.7, r);
    g.beginPath();
    g.arc(bx, by, r - 3 * s, 3.72, 4.42);
    g.lineWidth = 1.8 * s;
    g.strokeStyle = '#ffffff8a';
    g.stroke();
    g.fillStyle = tone === 'low' ? '#ffffff' : '#091512';
    g.font = '700 ' + (v !== null && v >= 10 ? 14 : 16) * s + 'px Rubik,sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(v === null ? '–' : v.toFixed(1), snap(bx), snap(by + 1 * s), r * 1.75);
    if (tag.classList.contains('show')) {
      const tx = clamp(bx + (bx < w / 2 ? 1 : -1) * (r + 39), 36, w - 36);
      let ty = by;
      ui.discs.forEach(disc => {
        const cy = disc.y - (disc.button.hasAttribute('aria-current') ? 9 : 0),
          clearance = badge / 2 + 14;
        if (Math.abs(tx - disc.x) < badge / 2 + 33 && Math.abs(ty - cy) < clearance) {
          ty = ty > cy + 12 ? cy + clearance : cy - clearance;
        }
      });
      tag.style.left = 'clamp(37px,' + tx + 'px,100% - 37px)';
      tag.style.top = clamp(ty, 15 - pad, h - 15) + 'px';
    }
  }
  function footing(x: number, y: number, dir: number) {
    for (let d = 19; d >= 8; d--) {
      for (let i = 0; i < 2; i++) {
        const side = i ? -dir : dir,
          xx = x + d * side * scale;
        if (xx < 9 * scale || xx > w - 9 * scale) continue;
        const rise = (ground(xx) - y) / scale;
        if (Math.abs(rise) <= 8) return { x: d * side, y: rise };
      }
    }
    return { x: dir * 6, y: 0 };
  }
  function party(x: number, step: number, speed: number, t: number, dt: number, value: number | null) {
    const s = scale,
      y = ground(x),
      dir = x > w - 29 * s ? -1 : 1,
      spot = footing(x, y, dir);
    let pup = motion.pup;
    if (!pup || isStill()) pup = spot;
    const amount = 1 - Math.exp(-dt * 17),
      distance = Math.abs(spot.x - pup.x);
    if (distance < 0.05 && Math.abs(spot.y - pup.y) < 0.05) pup = spot;
    pup.x = lerp(pup.x, spot.x, amount);
    pup.y = lerp(pup.y, spot.y, amount);
    motion.pup = pup;
    const hop = Math.min(1, distance / 6) * Math.max(0, 1 - Math.abs(pup.x) / 19);
    const dx = clamp(x + pup.x * s, 9 * s, w - 9 * s),
      dy = y + Math.max(-8, pup.y - hop * 3) * s;
    const sniff = ease((Math.sin(t * 1.32) - 0.45) * 2) * (1 - speed),
      sit = ease((Math.cos(t * 1.32) - 0.25) * 2) * (1 - speed);
    const dark = sun[Math.round(x)]! < -5;
    const facing = day.film.live && x > 28 * s && x < w - 28 * s ? Math.sign(spot.x) : dir;
    pennant(x, y, facing, dt);
    balloon(x, y, value, facing, speed, t, dt, dark);
    drawWalkers(x, y, dx, dy, facing, step, speed, sit, sniff, dark);
    return distance > 0.05 || Math.abs(spot.y - pup.y) > 0.05;
  }

  let last = 0;

  // Pause at the ends of short sections. Film time keeps the stops repeatable on replay.
  function stroll(along: number) {
    const segment = Math.floor(along / 1200);
    return ((segment + ease((along / 1200 - segment - 0.29) / 0.42)) * w) / 72;
  }

  return function draw(at: number, playing: boolean, dt: number, now: number) {
    const { live } = day.film;
    const position = live ? dial.seam : dial.along(at);
    const still = isStill(),
      active = (playing || live) && !still;
    const target = active && playing && !ui.pressed && now >= ui.until ? stroll(position) : (position * w) / DAY;
    let locationX = motion.position === undefined ? undefined : motion.position * w;
    if (still || locationX === undefined || Math.abs(target - locationX) > w * 0.94) {
      locationX = target;
      delete motion.pup;
      delete motion.rise;
    }
    if (active) motion.elapsed += dt;
    const diff = Math.abs(target - locationX) < 0.001 ? 0 : target - locationX,
      run = Math.abs(diff) > 2 * scale;
    const limit = dt * (live && Math.abs(diff) < 12 * scale && !ui.pressed ? 11 * scale : w * 2.65);
    const step = clamp(diff, -limit, limit);
    locationX += step;
    motion.position = locationX / w;
    const speed = Math.min(1, Math.abs(step) / Math.max(0.001, dt * 5 * scale));
    motion.phase += Math.min(dt * 21, (Math.abs(step) * 1.15) / scale);
    if (now >= ui.until && !ui.pressed) tag.classList.remove('show');
    let hopping = false;
    if (now - last > 30 || !active || ui.pressed || run || dt === 0) {
      const x = clamp(locationX, 8 * scale, w - 8 * scale);
      g.clearRect(0, -pad, w, h + pad);
      falling(g, flakes, colour, day.season, scale, motion.elapsed, (x * DAY) / w);
      g.drawImage(trail, 0, 0, x * ratio, trail.height, 0, -pad, x, h + pad);
      const reading = readingAt(today?.readings ?? [], at);
      fresh = live && isFresh(reading, at);
      hopping = party(x, motion.phase, speed, motion.elapsed, dt, reading?.value ?? null);
      if (tag.classList.contains('show')) {
        const label = clock(position >= DAY - 1 ? dial.dawn : at);
        if (tag.textContent !== label) tag.textContent = label;
      }
      last = now;
    }
    return active || hopping || climbing || speed > 0 || now < ui.until || (!fresh && (motion.held ?? 0) > 0.01);
  };
}
