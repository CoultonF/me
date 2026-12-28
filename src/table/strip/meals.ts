/* The three enamel meal discs along the top of the paper. */
import type { Today } from '../data/today';
import { el } from '../dom';
import { clamp } from '../math';
import { clock } from '../time';
import type { Layout } from './paper';

const ART = {
  coffee:
    '<path stroke="#805541" stroke-width="1.7" fill="none" d="M12 9q-2-1.4 0-4m5 4q-2-1.4 0-4"/><path stroke="#1f4588" stroke-width="2.4" fill="none" d="M21 14q8-1 4 4l-5 1M8 24h14"/><path fill="#214985" d="M6 12h16q0 11-8 11T6 12"/><ellipse cx="14" cy="12" rx="8" ry="2.1" fill="#70412a"/><path fill="#437dc4" d="M9 15l1 4 3 2-2-6"/>',
  lunch:
    '<path stroke="#7c4c25" stroke-width="2.8" d="M17 16l8-10"/><path fill="#1e4380" d="M4 14h24q-2 10-9 10v1h-6v-1Q6 23 4 14"/><ellipse fill="#de632c" stroke="#1e4380" stroke-width="1.5" cx="16" cy="14" rx="11.4" ry="3"/><path stroke="#ffd05d" stroke-width="1.6" d="M10 14l2-1m3 2 2-1"/><path fill="#639ad6" d="M7 17l3 4 5 2-4-5"/>',
  dinner:
    '<circle cx="16" cy="16" r="8.4" stroke="#214985" stroke-width="2" fill="#fff"/><circle cx="16" cy="16" r="5.7" fill="#dbe6eb"/><path fill="#a25732" d="M12 13q8-3 7 2l-5 5q-5-2-2-7"/><circle cx="19" cy="18" r="2.6" fill="#649049"/><path stroke="#214985" stroke-width="1.65" fill="none" d="M4 10v4q1.5 3 3 0v-4m-1.5 0v12m21 0V10l-1.5 7h1.5"/>',
};

export interface Disc {
  key: keyof typeof ART;
  name: string;
  button: HTMLButtonElement;
  at: number;
  x: number;
  y: number;
}

export function createMeals({ meals }: Today, jump: (at: number) => void, settled: () => void) {
  function disc(key: keyof typeof ART, name: string) {
    const { at } = meals[key];
    const button = el('button.food', {
      type: 'button',
      'aria-label': name + ' at ' + clock(at),
      onclick: () => jump(item.at),
      ontransitionend: settled,
    });
    button.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 32 32" stroke-linecap="round" stroke-linejoin="round">' +
      ART[key] +
      '</svg>';
    const item: Disc = { button, key, name, at, x: 0, y: -2 };
    return item;
  }
  return [disc('coffee', 'Coffee'), disc('lunch', 'Lunch'), disc('dinner', 'Dinner')];
}

export function placeMeals(discs: Disc[], { width, xAt, badge, scale }: Layout, ground: (x: number) => number) {
  let left = 22;
  discs.forEach((disc, i) => {
    disc.x = clamp(xAt(disc.at), left, width - 22 - 44 * (discs.length - 1 - i));
    // At a tall peak the walker needs room for the hat beneath the disc.
    disc.y = -2;
    const radius = badge / 2 + 1;
    for (let offset = -radius; offset <= radius; offset++) {
      const clearance = Math.sqrt(radius * radius - offset * offset);
      disc.y = Math.min(disc.y, ground(disc.x + offset) - 25 * scale - clearance);
    }
    disc.button.style.left = disc.x + 'px';
    left = disc.x + 44;
  });
}
