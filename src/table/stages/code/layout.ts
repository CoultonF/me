// The machine is drawn in millimetres, with its centre line at x = 0.
import type { Box } from '../../stage';

export function layout(width: number, height: number, weeks: number) {
  const wide = width / height > 0.84;
  const half = wide ? 288 : 200;
  const scale = Math.min(width / (half * 1.92), height / 702);
  const across = Math.min(width / (half * 2), scale * 1.065);
  const centre = width / 2;
  const top = (height - 688 * scale) / 2;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const pitch = (wide ? 14.35 : 9.58) * Math.min(1, 37 / Math.max(1, weeks));
  const hopper = wide ? -73 : -26;
  const pivot = wide ? 150 : 93;
  const pixelWidth = Math.ceil(half * 2 * across * ratio);
  const pixelHeight = Math.ceil(688 * scale * ratio);
  function target(x: number, y: number, w: number, h: number): Box {
    const width = Math.max(w * across, 44),
      height = Math.max(h * scale, 44);
    return { x: centre + (x + w / 2) * across - width / 2, y: top + (y + h / 2) * scale - height / 2, width, height };
  }
  return {
    width,
    height,
    wide,
    half,
    scale,
    across,
    centre,
    top,
    ratio,
    pitch,
    hopper,
    pivot,
    pixelWidth,
    pixelHeight,
    lever: target(pivot - 26, 235, 119, 158),
    bin: target(hopper - 75, 86, 150, 103),
    tray: target((-pitch * weeks) / 2, 550, pitch * weeks, 72),
    slot(week: number, row: number) {
      return { x: (week - (weeks - 1) / 2) * pitch, y: 556 + 9.9 * row, r: pitch * 0.427 };
    },
  };
}

export type Layout = ReturnType<typeof layout>;

export function place(element: HTMLElement, { x, y, width, height }: Box) {
  Object.assign(element.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' });
}
