// Fit the laptop to the table and arrange the icons above the dock.
import type { Day } from '../../day';
import { clamp } from '../../math';
import { keyboard } from './keyboard';
import { wallpaper } from './wallpaper';

interface Laptop {
  desk: HTMLElement;
  lid: HTMLElement;
  screen: HTMLElement;
  grid: HTMLElement;
  dock: HTMLElement;
}

export function createLayout(day: Day, { desk, lid, screen, grid, dock }: Laptop) {
  let paintKey = '';
  return function layout() {
    const w = desk.clientWidth,
      h = desk.clientHeight;
    if (!w || !h) return;
    const light = day.light();
    const snow = day.season === 'winter';
    const small = w / h < 1.02 || (w < 620 && h >= 500),
      short = h < 500;
    const margin = small ? -10 : Math.round(Math.max(w * 0.067, (w - 1.85 * h) / 2, short ? 66 : 58));
    const top = small ? 10 : Math.round(h * 0.032),
      foot = Math.round(h * (small ? 0.079 : 0.104));
    const edge = small ? 10 : short ? 11 : 18,
      crown = small ? 18 : edge,
      chin = small ? 15 : short ? 14 : 23;
    const width = w - 2 * margin,
      height = h - top - foot,
      screenWidth = width - 2 * edge,
      screenHeight = height - crown - chin;
    Object.assign(lid.style, { left: margin + 'px', top: top + 'px', width: width + 'px', height: height + 'px' });
    Object.assign(screen.style, {
      left: edge + 'px',
      top: crown + 'px',
      width: screenWidth + 'px',
      height: screenHeight + 'px',
    });
    lid.style.setProperty('--metal', light.night > 0.55 ? '#887567' : light.sun.altitude < 5 ? '#c4a186' : '#d1d5cf');

    // Keep the two large paintings until the viewport or room light changes.
    const key = [
      w,
      h,
      devicePixelRatio,
      light.sun.altitude < 5,
      light.night > 0.5,
      snow,
      light.room,
      light.key,
      light.lamp,
    ].join('/');
    if (key !== paintKey) {
      desk.replaceChildren(keyboard(w, h, margin, top + height, width, small, light));
      const wall = wallpaper(screenWidth, screenHeight, light, snow);
      wall.className = 'valley';
      screen.replaceChild(wall, screen.firstChild!);
      paintKey = key;
    }

    const count = Math.max(1, grid.childElementCount);
    const columns = small ? Math.min(3, count) : count <= 5 ? count : Math.ceil(count / 2);
    const rows = Math.ceil(count / columns);
    const dockHeight = Math.round(clamp(screenHeight * 0.1, 52, 68)),
      topGap = small ? Math.max(38, screenHeight * 0.068) : short ? 9 : screenHeight * 0.06;
    const padding = small ? 11 : short ? 14 : screenWidth * 0.042,
      gap = small ? 12 : short ? 7 : screenHeight * 0.025;
    const row = (screenHeight - dockHeight - topGap - gap) / rows,
      column = (screenWidth - padding * 2) / columns;
    const fontSize = Math.min(column * 0.109, clamp(row * 0.156, 12, 17));
    const size = Math.round(Math.min(row - fontSize - 8, row * 0.666, column * (small ? 0.66 : 0.6), 124));
    grid.style.inset = `${topGap}px ${padding}px ${dockHeight + gap}px`;
    grid.style.fontSize = `${fontSize}px`;
    grid.style.setProperty('--tile', `${size}px`);
    grid.style.setProperty('--cols', String(columns));
    dock.style.height = `${dockHeight}px`;
    dock.style.setProperty('--dock', `${clamp(dockHeight - 12, 38, 54)}px`);
  };
}
