// The paper project card and the two links in the dock.
import { LINKS, NAME } from '../../about-copy';
import type { Repository } from '../../data/code';
import { context2d, createCanvas, discLink, el } from '../../dom';
import { createIcon } from '../../icons';
import { grain } from '../../paint';
import { dateLabel, dayOf } from '../../time';

function external(link: HTMLAnchorElement) {
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

export function createDock() {
  const tooth = createCanvas(180, 90);
  tooth.setAttribute('aria-hidden', 'true');
  const g = context2d(tooth);
  g.fillStyle = '#888';
  g.fillRect(0, 0, 180, 90);
  grain(g, 180, 90, 0.78);
  return el('div.dock', {}, [
    external(el('a.github', { href: LINKS.github, 'aria-label': NAME + ' on GitHub' }, createIcon('github'))),
    external(el('a.linkedin', { href: LINKS.linkedin, 'aria-label': NAME + ' on LinkedIn' }, createIcon('linkedin'))),
    tooth,
  ]);
}

function paper() {
  const canvas = createCanvas(440, 360);
  canvas.setAttribute('aria-hidden', 'true');
  const g = context2d(canvas);
  g.fillStyle = '#f7f4ec';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#e4e2db';
  g.fillRect(0, 0, 440, 35);
  g.fillStyle = '#cecabe';
  g.fillRect(0, 34, 440, 1.1);
  grain(g, canvas.width, canvas.height, 0.48);
  return el('div.paper', {}, canvas);
}

const colours = new Map([
  ['Python', '#3474a3'],
  ['TypeScript', '#2679c5'],
  ['Lua', '#2b3480'],
  ['JavaScript', '#e6b829'],
  ['Shell', '#6d9c50'],
]);

export function tally({ stars, forks }: Repository) {
  const counts: string[] = [];
  if (stars) counts.push(stars + (stars === 1 ? ' star' : ' stars'));
  if (forks) counts.push(forks + (forks === 1 ? ' fork' : ' forks'));
  return counts;
}

export function card(repo: Repository, tile: HTMLCanvasElement, back: () => void) {
  const { name, language, description, pushedAt } = repo;
  const out = external(discLink('out', 'Open ' + name + ' on GitHub', repo.url));
  const close = el('button.dismiss', { type: 'button', 'aria-label': 'Close project', onclick: back });
  const art = createCanvas(tile.width, tile.height);
  art.setAttribute('aria-hidden', 'true');
  context2d(art).drawImage(tile, 0, 0);
  const details = el('div.details', {}, [
    el(name.length > 15 ? 'strong.long' : 'strong', {}, name),
    language
      ? el('span.language', {}, [el('i', { style: 'background:' + (colours.get(language) ?? 'var(--rim)') }), language])
      : null,
  ]);
  const notes = tally(repo);
  if (pushedAt > 0) notes.push(dateLabel(dayOf(pushedAt), { short: true, year: true }));
  const panel = el('div.project', { role: 'dialog', 'aria-modal': 'true', 'aria-label': name }, [
    paper(),
    close,
    el('span.notes-line', {}, notes.join(' · ')),
    el('div.main', {}, [art, details, out]),
    description ? el('p', {}, description) : null,
  ]);
  return { panel, focus: out };
}
