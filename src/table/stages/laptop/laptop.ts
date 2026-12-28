// A laptop full of projects, each opening into a paper card.
import type { Repository } from '../../data/code';
import type { Day } from '../../day';
import { el, isStill } from '../../dom';
import type { Stage } from '../../stage';
import { card, createDock, tally } from './card';
import { createLayout } from './layout';
import { loadLettering } from './paintings';
import { folderTile, projectTile } from './tiles';
import './laptop.css';

const settings = new Set(['dotfiles', '.dotfiles', 'dotfiles2', 'nvim', 'vscode-config']);

interface Project {
  repo: Repository;
  tile: HTMLCanvasElement;
}

type App = { kind: 'project'; project: Project } | { kind: 'folder'; inside: Project[] };

function arrange(repositories: readonly Repository[]) {
  const newest = repositories[0]?.pushedAt ?? 0;
  const apps: App[] = [];
  const inside: Project[] = [];
  for (const repo of repositories) {
    const setting = settings.has(repo.name);
    if (apps.length >= 12 && !(setting && inside.length)) continue;
    const project = { repo, tile: projectTile(repo, newest) };
    if (setting) {
      if (!inside.length) apps.push({ kind: 'folder', inside });
      inside.push(project);
    } else {
      apps.push({ kind: 'project', project });
    }
  }
  return apps;
}

function summary(apps: App[]) {
  const folder = apps.find(app => app.kind === 'folder');
  const count = apps.length + (folder ? folder.inside.length - 1 : 0);
  const projects =
    count > 1
      ? `${count} public repositories on screen, newest push first. Older icons are sun-faded. `
      : count
        ? 'One public repository on screen. '
        : '';
  const grouped = folder ? 'Settings in the dotfiles folder. ' : '';
  return projects + grouped + 'GitHub and LinkedIn profiles in the dock.';
}

export async function createStage(day: Day): Promise<Stage> {
  const { repositories } = await day.data.code();
  await loadLettering(repositories);
  const apps = arrange(repositories);
  const desk = el('div.desk', { 'aria-hidden': 'true' });
  const grid = el('div.launch');
  const dock = createDock();
  const screen = el('div.display', {}, [el('canvas'), grid, dock]);
  const lid = el('div.lid', {}, [screen, el('div.lens', { 'aria-hidden': 'true' })]);
  const veil = el('div.veil');
  veil.hidden = true;
  const layout = createLayout(day, { desk, lid, screen, grid, dock });

  let root: HTMLElement;
  let origin: HTMLButtonElement | null = null;
  let listeners: AbortController;
  let idleTimer = 0;
  let drift: Animation[] = [];

  function stopAnimations() {
    for (const animation of [...lid.getAnimations({ subtree: true }), ...veil.getAnimations({ subtree: true })])
      animation.cancel();
  }

  function stopDrift() {
    clearTimeout(idleTimer);
    drift.forEach(animation => animation.cancel());
    drift = [];
  }

  function quiet() {
    stopDrift();
    if (isStill() || origin || !apps.length || day.openStage !== 'laptop') return;
    idleTimer = window.setTimeout(() => {
      if (isStill() || document.hidden || origin || day.openStage !== 'laptop') return;
      drift = buttons.map((button, i) =>
        button.animate(
          { transform: ['translateY(0)', 'translateY(' + (i % 2 === 0 ? -4 : 3) + 'px)', 'translateY(0)'] },
          { duration: 6300 + i * 190, delay: 140 * (i % 5), easing: 'ease-in-out' },
        ),
      );
    }, 30000);
  }

  function hide() {
    const home = origin;
    origin = null;
    veil.hidden = true;
    veil.replaceChildren();
    lid.inert = false;
    home?.focus({ preventScroll: true });
  }

  function back() {
    if (!origin) return false;
    hide();
    day.setAddress('laptop', '');
    day.play('tick', 0.35);
    return true;
  }

  function show(home: HTMLButtonElement, panel: HTMLElement, focus: HTMLElement) {
    stopDrift();
    origin = home;
    veil.replaceChildren(panel);
    veil.hidden = false;
    lid.inert = true;
    const box = home.getBoundingClientRect();
    const x = box.left + (box.width - root.clientWidth) / 2;
    const y = box.top + (box.height - root.clientHeight) / 2;
    panel.style.transformOrigin = `calc(50% + ${x}px) calc(50% + ${y}px)`;
    // A direct link opens the card before the host focuses the stage.
    queueMicrotask(() => {
      if (focus.isConnected) focus.focus({ preventScroll: true });
    });
    if (!isStill())
      panel.animate({ transform: ['scale(.7)', 'scale(1)'], opacity: [0, 1] }, { duration: 180, easing: 'ease-out' });
  }

  function showProject({ repo, tile }: Project, home: HTMLButtonElement) {
    const { panel, focus } = card(repo, tile, back);
    show(home, panel, focus);
  }

  function launch(project: Project, home: HTMLButtonElement) {
    day.setAddress('laptop', project.repo.name);
    showProject(project, home);
    day.play('tick', 0.65);
  }

  function icon({ repo, tile }: Project) {
    return el(
      repo.name.length > 15 ? 'button.repo.long' : 'button.repo',
      { type: 'button', 'aria-label': [repo.name, ...tally(repo)].join(', '), 'aria-haspopup': 'dialog' },
      [tile, el('span', {}, repo.name)],
    );
  }

  function unpack(inside: Project[], home: HTMLButtonElement) {
    const list = inside.map(project => {
      const button = icon(project);
      button.onclick = () => launch(project, home);
      return button;
    });
    const panel = el('div.folder', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'dotfiles folder' }, list);
    show(home, panel, list[0]!);
    day.play('tick', 0.5);
  }

  const buttons = apps.map(app => {
    if (app.kind === 'project') return icon(app.project);
    const count = app.inside.length;
    return el(
      'button.repo',
      {
        type: 'button',
        'aria-label': 'Folder dotfiles, ' + count + (count === 1 ? ' repository' : ' repositories'),
        'aria-haspopup': 'dialog',
      },
      [folderTile(app.inside.map(project => project.tile)), el('span', {}, 'dotfiles')],
    );
  });
  grid.replaceChildren(...buttons);

  function route(sub: string) {
    for (const [index, app] of apps.entries()) {
      const projects = app.kind === 'folder' ? app.inside : [app.project];
      const match = projects.find(({ repo }) => repo.name === sub);
      if (match) return showProject(match, buttons[index]!);
    }
    hide();
  }

  function open({ sub }: { sub: string }) {
    listeners = new AbortController();
    const { signal } = listeners;
    apps.forEach((app, index) => {
      const button = buttons[index]!;
      button.addEventListener(
        'click',
        () => {
          if (app.kind === 'folder') unpack(app.inside, button);
          else launch(app.project, button);
        },
        { signal },
      );
    });
    for (const event of ['pointerdown', 'keydown', 'focusin']) root.addEventListener(event, quiet, { signal });
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener(
      'change',
      () => {
        if (isStill()) stopAnimations();
        quiet();
      },
      { signal },
    );
    veil.addEventListener(
      'click',
      event => {
        if (event.target === veil) back();
      },
      { signal },
    );
    layout();
    route(sub);
    quiet();
    if (isStill()) return;
    lid.animate(
      { transform: ['perspective(1700px) rotateX(-19deg) scaleY(.9)', 'none'] },
      { duration: 610, easing: 'cubic-bezier(.22,.68,.18,1)' },
    );
    grid.animate({ opacity: [0, 1] }, { duration: 470, delay: 220, fill: 'backwards' });
    dock.animate({ opacity: [0, 1] }, { duration: 370, delay: 150, fill: 'backwards' });
  }

  return {
    mount(container) {
      root = container;
      root.replaceChildren(el('p.vh', {}, summary(apps)), desk, lid, veil);
    },
    open,
    back,
    route,
    resize: layout,
    close() {
      listeners.abort();
      stopDrift();
      stopAnimations();
      hide();
      return 0;
    },
    key(event) {
      if (!origin || event.key !== 'Tab') return false;
      const stops = [...veil.querySelectorAll<HTMLElement>('button,a')];
      const at = stops.findIndex(stop => stop === document.activeElement);
      if (at >= 0 && (event.shiftKey ? at > 0 : at < stops.length - 1)) return false;
      stops.at(event.shiftKey ? -1 : 0)?.focus({ preventScroll: true });
      return true;
    },
  };
}
