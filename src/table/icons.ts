/* The few signs that stand in for words, each drawn in a 24 x 24 box. Outlines are 2.3 wide with round ends. */
interface Icon {
  readonly solid: boolean;
  readonly path: string;
}

export const ICONS = {
  back: { solid: false, path: 'M19 12H5.5M11.5 5.5L5 12l6.5 6.5' },
  prev: { solid: false, path: 'M15 4.8L7.8 12l7.2 7.2' },
  next: { solid: false, path: 'M9 4.8l7.2 7.2L9 19.2' },
  play: { solid: true, path: 'M8 4.6v14.8L20 12z' },
  pause: { solid: true, path: 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z' },
  note: {
    solid: false,
    path: 'M9.2 17.4V5.9l9.6-2v11.4M9.2 17.4a2.6 2.6 0 1 1-2.6-2.6 2.6 2.6 0 0 1 2.6 2.6zM18.8 15.3a2.6 2.6 0 1 1-2.6-2.6 2.6 2.6 0 0 1 2.6 2.6z',
  },
  mute: {
    solid: false,
    path: 'M9.2 17.4V9.6M9.2 5.9l9.6-2v8.8M9.2 17.4a2.6 2.6 0 1 1-2.6-2.6 2.6 2.6 0 0 1 2.6 2.6zM4 4l16 16',
  },
  out: { solid: false, path: 'M9 5.5h9.5V15M18.2 5.8L6 18' },
  turn: {
    solid: false,
    path: 'M4.6 12a7.4 7.4 0 0 1 12.9-5l2 2.1M19.7 4.4v4.9h-4.9M19.4 12a7.4 7.4 0 0 1-12.9 5l-2-2.1M4.3 19.6v-4.9h4.9',
  },
  loop: { solid: false, path: 'M12 3.8a8.2 8.2 0 1 1-4.4 1.3' },
  drop: { solid: true, path: 'M12 2.8c3.9 4.8 6.5 8 6.5 11.6a6.5 6.5 0 0 1-13 0c0-3.6 2.6-6.8 6.5-11.6z' },
  wave: { solid: false, path: 'M2.8 14.6C4.7 6.3 7.3 6.3 9.3 12s4.5 6.5 6.2.4S19 6.7 21.2 9.2' },
  drops: {
    solid: true,
    path: 'M12 1.6c1.9 2.3 3.2 3.9 3.2 5.7a3.2 3.2 0 0 1-6.4 0c0-1.8 1.3-3.4 3.2-5.7zM6.1 11.9c1.9 2.3 3.2 3.9 3.2 5.7a3.2 3.2 0 0 1-6.4 0c0-1.8 1.3-3.4 3.2-5.7zM17.9 11.9c1.9 2.3 3.2 3.9 3.2 5.7a3.2 3.2 0 0 1-6.4 0c0-1.8 1.3-3.4 3.2-5.7z',
  },
  sun: {
    solid: false,
    path: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M18.6 5.4l-1.5 1.5M6.9 17.1l-1.5 1.5',
  },
  moon: { solid: true, path: 'M19.8 14.9A8.4 8.4 0 1 1 9.4 4.2a6.9 6.9 0 0 0 10.4 10.7z' },
  cup: {
    solid: false,
    path: 'M4.6 9.5h11.6v4.6a5 5 0 0 1-5 5H9.6a5 5 0 0 1-5-5zM16.2 11h1.4a2.4 2.4 0 0 1 0 4.8h-1.7M8.4 6.4c-.9-1.2.9-1.8 0-3M12.4 6.4c-.9-1.2.9-1.8 0-3',
  },
  bowl: {
    solid: false,
    path: 'M3 11.4h18c0 4-2.5 6.9-5.8 7.8v1H8.8v-1C5.5 18.3 3 15.4 3 11.4zM9 8.2c-.9-1.2.9-1.8 0-3M13 8.2c-.9-1.2.9-1.8 0-3',
  },
  plate: {
    solid: false,
    path: 'M12 5.4a6.6 6.6 0 1 0 0 13.2 6.6 6.6 0 0 0 0-13.2zM12 8.7a3.3 3.3 0 1 0 0 6.6 3.3 3.3 0 0 0 0-6.6zM2.6 5v4.2a1.3 1.3 0 0 0 1.3 1.3V19M21.4 5c-1.5 1-1.9 3.5-1.9 6h1.9m0-6v14',
  },
  medal: { solid: false, path: 'M7.5 3l4.5 8 4.5-8M12 11a5 5 0 1 0 0 10 5 5 0 0 0 0-10z' },
  watch: {
    solid: false,
    path: 'M9 6.2h6a2 2 0 0 1 2 2v7.6a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V8.2a2 2 0 0 1 2-2zM8.9 6.2l.7-3.4h4.8l.7 3.4M8.9 17.8l.7 3.4h4.8l.7-3.4',
  },
  flag: { solid: false, path: 'M6 21V4.2M6 4.6h11.4l-2.6 3.7 2.6 3.7H6' },
  star: { solid: true, path: 'M12 3.2l2.7 5.7 6.2.8-4.5 4.4 1.1 6.2L12 17.3l-5.5 3 1.1-6.2-4.5-4.4 6.2-.8z' },
  run: {
    solid: false,
    path: 'M14.9 5.7a1.5 1.5 0 1 0 .01 0zM13.3 9.3L9.9 14l4 2.4v4.6M9.9 14l-1.6 3.2H4.5M13.3 9.3L9.3 9l-2 2.9M13.3 9.3l2.5 3 3.3-.4',
  },
  walk: {
    solid: false,
    path: 'M13.2 5a1.5 1.5 0 1 0 .01 0zM12.3 8.7v5.5l3 2.7.7 4.1M12.3 14.2l-1.6 3.2L8 21M12.3 8.7l-3.2 2.2-.3 3.1M12.3 8.7l2.8 2.9 2.3.5',
  },
  ski: {
    solid: false,
    path: 'M13.7 4.6a1.5 1.5 0 1 0 .01 0zM12.3 8.5l-1.9 4.9 3.5 2.2-.5 4.2M12.3 8.5l3.5 2.9 2.2-.4M12.3 8.5l-3 1.8-1.5 3M18 11l1.7 8.8M7.8 13.3l-3 6.5M3 21.3h15.5l2-1',
  },
  ride: {
    solid: false,
    path: 'M6 13.2a3.6 3.6 0 1 0 .01 0zM18 13.2a3.6 3.6 0 1 0 .01 0zM6 16.8l3.8-7.2h5.4L18 16.8M9.8 9.6l3 7.2H6M8.4 7.4h2.8M15.2 9.6l-.9-3h2.5',
  },
  github: {
    solid: true,
    path: 'M12 1.8A10.2 10.2 0 0 0 1.8 12c0 4.5 2.9 8.3 7 9.7.5.1.7-.2.7-.5v-1.7c-2.9.6-3.5-1.4-3.5-1.4-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.2-4.6-5.1 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .9-.3 2.8 1.1a9.5 9.5 0 0 1 5.2 0c1.9-1.4 2.8-1.1 2.8-1.1.5 1.4.2 2.4.1 2.7.7.7 1 1.6 1 2.7 0 3.9-2.4 4.8-4.6 5.1.4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10.2 10.2 0 0 0 12 1.8z',
  },
  linkedin: {
    solid: true,
    path: 'M4.2 9h3.4v11H4.2zM5.9 3.6a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM10 9h3.2v1.5c.5-.9 1.6-1.8 3.3-1.8 3.5 0 4.1 2.3 4.1 5.3v6h-3.4v-5.3c0-1.3 0-2.9-1.8-2.9s-2 1.4-2 2.8V20H10z',
  },
  chart: { solid: false, path: 'M4.5 19.5h15M7.2 16v-4.4M12 16V6.4M16.8 16V9.2' },
  offline: {
    solid: false,
    path: 'M7.4 18h9.3a3.9 3.9 0 0 0 .5-7.7A5.5 5.5 0 0 0 7 9.2 4.4 4.4 0 0 0 7.4 18zM4 4l16 16',
  },
} as const satisfies Record<string, Icon>;

export type IconName = keyof typeof ICONS;

const SVG = 'http://www.w3.org/2000/svg';

/** An SVG element 1.5em square, in the colour of the text round it. */
export function createIcon(name: IconName): SVGSVGElement {
  const { solid, path } = ICONS[name];
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `ic ic-${name}${solid ? ' solid' : ''}`);
  svg.setAttribute('aria-hidden', 'true');
  const shape = document.createElementNS(SVG, 'path');
  shape.setAttribute('d', path);
  svg.appendChild(shape);
  return svg;
}
