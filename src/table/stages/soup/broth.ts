// Incompressible flow in a 56 by 56 grid, with ripples at twice the resolution.
import { clamp } from '../../math';
import type { Point } from './glyphs';
export const N = 56,
  M = 112;
const SPAN = 2.1,
  H = SPAN / N,
  NN = N * N;
export type Broth = ReturnType<typeof createBroth>;
export function createBroth() {
  let u = new Float32Array(NN),
    v = new Float32Array(NN),
    u2 = new Float32Array(NN),
    v2 = new Float32Array(NN),
    pressure = new Float32Array(NN),
    divergence = new Float32Array(NN),
    ox = new Float32Array(NN),
    oy = new Float32Array(NN),
    ox2 = new Float32Array(NN),
    oy2 = new Float32Array(NN),
    mask = new Float32Array(NN),
    flow = new Float32Array(NN * 4);
  let wave = new Float32Array(M * M),
    previous = new Float32Array(M * M),
    next = new Float32Array(M * M),
    water = new Float32Array(M * M);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const r = Math.hypot((x + 0.5) * H - SPAN / 2, (y + 0.5) * H - SPAN / 2);
      mask[y * N + x] = r < 0.99 ? 1 : 0;
    }
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const q = Math.hypot(((x + 0.5) * SPAN) / M - SPAN / 2, ((y + 0.5) * SPAN) / M - SPAN / 2);
      water[y * M + x] = q < 1 ? 1 : 0;
    }
  function sample(f: Float32Array, gx: number, gy: number) {
    gx = clamp(gx, 0, N - 1.001);
    gy = clamp(gy, 0, N - 1.001);
    const a = gx | 0,
      b = gy | 0,
      fx = gx - a,
      fy = gy - b,
      k = b * N + a;
    return (f[k]! * (1 - fx) + f[k + 1]! * fx) * (1 - fy) + (f[k + N]! * (1 - fx) + f[k + N + 1]! * fx) * fy;
  }
  const vel: Point = [0, 0];
  return {
    flow,
    get wave() {
      return wave;
    },
    at(px: number, py: number) {
      const gx = (px + SPAN / 2) / H - 0.5,
        gy = (py + SPAN / 2) / H - 0.5;
      vel[0] = sample(u, gx, gy);
      vel[1] = sample(v, gx, gy);
      return vel;
    },
    curl(px: number, py: number) {
      const e = H;
      const a = this.at(px + e, py)[1],
        b = this.at(px - e, py)[1],
        c = this.at(px, py + e)[0],
        d = this.at(px, py - e)[0];
      return (a - b - c + d) / (2 * e);
    },
    push(sx: number, sy: number, vx: number, vy: number, rad: number, k: number) {
      const g0 = Math.max(1, ((sx - rad * 2 + SPAN / 2) / H) | 0),
        g1 = Math.min(N - 2, ((sx + rad * 2 + SPAN / 2) / H) | 0),
        h0 = Math.max(1, ((sy - rad * 2 + SPAN / 2) / H) | 0),
        h1 = Math.min(N - 2, ((sy + rad * 2 + SPAN / 2) / H) | 0);
      for (let y = h0; y <= h1; y++)
        for (let x = g0; x <= g1; x++) {
          let dx = (x + 0.5) * H - SPAN / 2 - sx,
            dy = (y + 0.5) * H - SPAN / 2 - sy,
            w = Math.exp(-(dx * dx + dy * dy) / (rad * rad)) * k;
          if (w > 1) w = 1;
          const c = y * N + x;
          u[c]! += (vx - u[c]!) * w;
          v[c]! += (vy - v[c]!) * w;
        }
    },
    swirl(w: number, k: number) {
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const c = y * N + x;
          if (!mask[c]!) continue;
          const px = (x + 0.5) * H - SPAN / 2,
            py = (y + 0.5) * H - SPAN / 2,
            r2 = px * px + py * py,
            f = k * (1 - r2 * 0.75);
          u[c]! += (-py * w - u[c]!) * f;
          v[c]! += (px * w - v[c]!) * f;
        }
    },
    drop(sx: number, sy: number, amt: number, rad: number) {
      const c = SPAN / M,
        a = Math.max(1, ((sx - rad * 2.5 + SPAN / 2) / c) | 0),
        b = Math.min(M - 2, ((sx + rad * 2.5 + SPAN / 2) / c) | 0),
        d = Math.max(1, ((sy - rad * 2.5 + SPAN / 2) / c) | 0),
        e = Math.min(M - 2, ((sy + rad * 2.5 + SPAN / 2) / c) | 0);
      for (let y = d; y <= e; y++)
        for (let x = a; x <= b; x++) {
          let dx = (x + 0.5) * c - SPAN / 2 - sx,
            dy = (y + 0.5) * c - SPAN / 2 - sy,
            w = Math.exp(-(dx * dx + dy * dy) / (rad * rad));
          wave[y * M + x]! += amt * w;
        }
    },
    step(dt: number) {
      const d = dt / H;
      for (let y = 1; y < N - 1; y++)
        for (let x = 1; x < N - 1; x++) {
          const c = y * N + x;
          if (!mask[c]!) {
            u2[c] = v2[c] = 0;
            continue;
          }
          const gx = x - u[c]! * d,
            gy = y - v[c]! * d;
          u2[c] = sample(u, gx, gy);
          v2[c] = sample(v, gx, gy);
          ox2[c] = sample(ox, gx, gy) + u[c]! * dt;
          oy2[c] = sample(oy, gx, gy) + v[c]! * dt;
        }
      [u, u2] = [u2, u];
      [v, v2] = [v2, v];
      [ox, ox2] = [ox2, ox];
      [oy, oy2] = [oy2, oy];
      for (let y = 1; y < N - 1; y++)
        for (let x = 1; x < N - 1; x++) {
          const c = y * N + x;
          divergence[c] = mask[c]! ? -0.5 * (u[c + 1]! - u[c - 1]! + v[c + N]! - v[c - N]!) : 0;
        }
      // Solve for pressure with a reflecting wall at the rim.
      for (let it = 0; it < 14; it++)
        for (let y = 1; y < N - 1; y++)
          for (let x = 1; x < N - 1; x++) {
            const c = y * N + x;
            if (!mask[c]!) continue;
            const pc = pressure[c]!;
            pressure[c] =
              pc +
              1.5 *
                (((mask[c + 1]! ? pressure[c + 1]! : pc) +
                  (mask[c - 1]! ? pressure[c - 1]! : pc) +
                  (mask[c + N]! ? pressure[c + N]! : pc) +
                  (mask[c - N]! ? pressure[c - N]! : pc) +
                  divergence[c]!) *
                  0.25 -
                  pc);
          }
      const damp = Math.exp(-dt * 1.15),
        relax = Math.exp(-dt * 0.35);
      for (let y = 1; y < N - 1; y++)
        for (let x = 1; x < N - 1; x++) {
          const c = y * N + x;
          if (!mask[c]!) {
            u[c] = v[c] = 0;
            continue;
          }
          const q = pressure[c]!;
          u[c] = (u[c]! - 0.5 * ((mask[c + 1]! ? pressure[c + 1]! : q) - (mask[c - 1]! ? pressure[c - 1]! : q))) * damp;
          v[c] = (v[c]! - 0.5 * ((mask[c + N]! ? pressure[c + N]! : q) - (mask[c - N]! ? pressure[c - N]! : q))) * damp;
          ox[c]! *= relax;
          oy[c]! *= relax;
        }

      for (let c = 0; c < NN; c++) {
        flow[c * 4] = ox[c]!;
        flow[c * 4 + 1] = oy[c]!;
        flow[c * 4 + 2] = u[c]!;
        flow[c * 4 + 3] = v[c]!;
      }
    },
    ripples() {
      for (let y = 1; y < M - 1; y++)
        for (let x = 1; x < M - 1; x++) {
          const c = y * M + x;
          if (!water[c]!) continue;
          const a = wave[c]!,
            s =
              (water[c + 1]! ? wave[c + 1]! : a) +
              (water[c - 1]! ? wave[c - 1]! : a) +
              (water[c + M]! ? wave[c + M]! : a) +
              (water[c - M]! ? wave[c - M]! : a) -
              4 * a;
          const n = (a + (a - previous[c]!) * 0.982 + 0.22 * s) * 0.996;
          next[c] = n;
        }
      [previous, wave, next] = [wave, next, previous];
    },
    still() {
      u.fill(0);
      v.fill(0);
      ox.fill(0);
      oy.fill(0);
      flow.fill(0);
      pressure.fill(0);
      wave.fill(0);
      previous.fill(0);
    },
  };
}
