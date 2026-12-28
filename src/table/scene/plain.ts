/* The same window and table without WebGL, painted in flat layers. */
import { context2d, createCanvas } from '../dom';
import { rgb, tint } from '../paint';
import { lights } from './art/valley.json';
import { GLASS, SILL_FRONT, artOf, opacity, type Item, type Layout } from './layout';
import { look, type Look } from './look';
import { boards } from './textures';
import { screens } from './screens';
import type { SceneState } from './types';

function outside(
  g: CanvasRenderingContext2D,
  far: HTMLCanvasElement,
  layout: Layout,
  light: Look,
  view: number,
  painting: HTMLImageElement,
) {
  const { width, height, horizon, sill, ppd } = layout;
  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, rgb(light.zenith));
  sky.addColorStop(0.6, rgb(light.middle));
  sky.addColorStop(1, rgb(light.horizon));
  g.fillStyle = sky;
  g.fillRect(0, 0, width, height);
  const scale = 24 / ppd,
    sx = (view - width / 2 / ppd - 190) * 24,
    sy = 360 - horizon * scale;
  const span = Math.min(840, sill * scale);
  const f = context2d(far);
  f.globalCompositeOperation = 'source-over';
  f.clearRect(0, 0, width, far.height);
  f.drawImage(painting, sx, Math.max(0, sy), width * scale, span, 0, Math.max(0, -sy / scale), width, span / scale);
  f.globalCompositeOperation = 'source-atop';
  f.fillStyle = `rgba(26,36,78,${(0.7 * light.night).toFixed(2)})`;
  f.fillRect(0, 0, width, far.height);
  g.drawImage(far, 0, 0);
  if (light.night > 0.3) {
    g.fillStyle = `rgba(255,214,132,${light.night.toFixed(2)})`;
    for (const point of lights) {
      const x = (point[0]! - sx) / scale,
        y = (point[1]! - sy) / scale;
      if (x > 0 && x < width && y < sill) g.fillRect(x, y, 1.3, 1.3);
    }
  }
}

function room(g: CanvasRenderingContext2D, layout: Layout, light: Look, wood: HTMLCanvasElement) {
  const { centre, width, height, post, mullion, focal, sill } = layout;
  g.fillStyle = rgb(light.room.map(value => value * 1.05));
  for (const [x, half] of [
    [post, 0.05],
    [mullion, 0.026],
  ] as const) {
    const span = (half * 2 * focal) / GLASS;
    for (const side of [-1, 1]) g.fillRect(centre + (side * x * focal) / GLASS - span / 2, 0, span, sill);
  }
  const table = sill + (focal * 0.057) / SILL_FRONT;
  g.fillStyle = '#c0935d';
  g.fillRect(0, sill - 18, width, table - sill + 18);
  g.drawImage(wood, 0, table);
  g.save();
  g.beginPath();
  g.rect(0, sill - 18, width, height);
  g.clip();
  tint(g, width, height, light);
  g.restore();
  return table;
}

export interface Pictures {
  watch?: HTMLCanvasElement;
  sheet?: HTMLCanvasElement;
}
function object(
  g: CanvasRenderingContext2D,
  layout: Layout,
  state: SceneState,
  item: Item,
  atlas: HTMLImageElement,
  pictures: Pictures,
) {
  const { name, size, z, base, flip } = item;
  if (!opacity(name, state) || (!state.dish && name === 'spoon')) return;
  const { metres, cell } = artOf(name, state.dog);
  const scale = (layout.focal / z) * size,
    width = metres.width * scale,
    height = (metres.height + metres.below) * scale;
  const x = layout.centre + (item.x * layout.focal) / z - width / 2,
    y = layout.horizon - (base * layout.focal) / z - metres.height * scale;
  g.save();
  if (name !== 'mat') {
    g.fillStyle = 'rgba(30,14,10,.30)';
    g.beginPath();
    g.ellipse(
      x + width / 2 + width * 0.04,
      y + metres.height * scale + metres.below * scale * 0.35,
      width * 0.44,
      Math.max(3, metres.below * scale * 0.62),
      0,
      0,
      7,
    );
    g.fill();
  }
  if (flip) {
    g.translate(2 * x + width, 0);
    g.scale(-1, 1);
  }
  g.drawImage(atlas, cell.x, cell.y, cell.width, cell.height, x, y, width, height);
  g.restore();
  screens(layout, item, state.laptopOn, (screen, crop, p) => {
    const picture = screen === 'watch' ? pictures.watch : pictures.sheet;
    if (!picture) return;
    const w = crop.width * picture.width,
      h = crop.height * picture.height;
    g.save();
    g.transform((p[2]! - p[0]!) / w, (p[3]! - p[1]!) / w, (p[6]! - p[0]!) / h, (p[7]! - p[1]!) / h, p[0]!, p[1]!);
    g.drawImage(picture, crop.x * picture.width, crop.y * picture.height, w, h, 0, 0, w, h);
    g.restore();
  });
}

function finish(g: CanvasRenderingContext2D, layout: Layout, lamp: number, table: number) {
  const { centre, width, height, sign, sill } = layout;
  if (lamp > 0.05) {
    const y = table + (height - table) * 0.3;
    const glow = g.createRadialGradient(centre, y, 10, centre, y, Math.max(width, height) * 0.62);
    glow.addColorStop(0, `rgba(255,190,110,${(0.2 * lamp).toFixed(3)})`);
    glow.addColorStop(0.45, 'rgba(120,70,50,0)');
    glow.addColorStop(1, `rgba(18,16,44,${(0.52 * lamp).toFixed(3)})`);
    g.fillStyle = glow;
    g.fillRect(0, sill - 18, width, height);
  }
  g.font = `700 ${sign.width * 0.19}px Rubik,sans-serif`;
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.lineWidth = sign.width * 0.022;
  g.strokeStyle = '#2c3350';
  g.fillStyle = '#dba94c';
  const x = sign.x + sign.width / 2;
  for (const [text, line] of [
    ['COULTON', 0.42],
    ['FRASER', 0.9],
  ] as const) {
    const y = sign.y + sign.height * line;
    g.strokeText(text, x, y);
    g.fillText(text, x, y);
  }
}

export function createPlain(original: HTMLCanvasElement) {
  const canvas = createCanvas(1, 1);
  canvas.setAttribute('aria-hidden', 'true');
  // The original still receives drags through the painting.
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  original.parentNode?.insertBefore(canvas, original.nextSibling);
  const opacity = original.style.opacity;
  original.style.opacity = '0';
  const g = context2d(canvas);
  let far = createCanvas(1, 1),
    wood: HTMLCanvasElement;
  function draw(
    layout: Layout,
    state: SceneState,
    atlas: HTMLImageElement,
    painting: HTMLImageElement,
    pictures: Pictures,
  ) {
    const { width, height, sill } = layout;
    if (canvas.width !== width * 2 || canvas.height !== height * 2) {
      canvas.width = width * 2;
      canvas.height = height * 2;
      wood = boards(width, height, 620);
    }
    if (far.width !== width || far.height !== Math.ceil(sill)) far = createCanvas(width, Math.ceil(sill));
    const light = look(state);
    g.setTransform(2, 0, 0, 2, 0, 0);
    outside(g, far, layout, light, layout.azimuth(state.azimuth), painting);
    const table = room(g, layout, light, wood);
    for (const item of layout.items) object(g, layout, state, item, atlas, pictures);
    finish(g, layout, state.lamp, table);
  }
  return {
    draw,
    remove() {
      canvas.remove();
      original.style.opacity = opacity;
    },
  };
}
