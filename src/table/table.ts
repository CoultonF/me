/* The home page: a table by the window with a day going by outside. Everything on it opens into a close-up. */
import { createTableData } from './data/table-data';
import type { Today } from './data/today';
import type { Day, StageId } from './day';
import { createDisplays } from './displays';
import { isStill, say } from './dom';
import { createFilm } from './film';
import { createGaze } from './gaze';
import { createHost, type HostEvents } from './host';
import { createLoop } from './loop';
import { ease, smooth } from './math';
import { createOutdoors } from './outdoors';
import { createRoom } from './room';
import { createScene } from './scene/scene';
import type { Dish, SceneState } from './scene/types';
import { seasonOf } from './seasons';
import { createSound } from './sound';
import { createStrip } from './strip';
import { createThings, type Touchable } from './things';
import { createDial, dateLabel, dayOf, hourOf, monthName } from './time';

/** What each close-up opens from. */
const DOORS: Record<StageId, Touchable> = {
  about: 'frame',
  code: 'machine',
  dinner: 'mat',
  laptop: 'laptop',
  races: 'medals',
  soup: 'mat',
  watch: 'watch',
};
const DISH_STAGES: Record<Dish, StageId> = { cup: 'code', bowl: 'soup', plate: 'dinner' };

/** A paused film is drawn when something moves. A running one needs no more than thirty pictures a second. */
const PICTURE_MILLISECONDS = 31;
/** The music steers by the film. Often enough is better than always, which would make it nervous. */
const SOUND_MILLISECONDS = 220;
/** The blind waits this long for the day's numbers, then goes up without them. */
const PATIENCE = 3000;
const MINUTE = 60_000;

const pause = (milliseconds: number) => new Promise<void>(done => setTimeout(done, milliseconds));
const find = <Found extends HTMLElement>(selector: string) => document.querySelector<Found>(selector)!;

export function layTable(): Day {
  const page = document.documentElement;
  const table = find('#film');
  const canvas = find<HTMLCanvasElement>('#scene');
  const stripRoot = find('#strip');

  const dial = createDial(Math.round(Date.now() / 1000));
  const data = createTableData(dial);
  const wake = () => loop.wake();
  const loop = createLoop(frame, () => !isCovered);
  const film = createFilm(dial, wake);
  const outdoors = createOutdoors(dial);
  const room = createRoom();
  const scene = createScene(canvas, { stripHeight: () => stripRoot.offsetHeight, changed: wake });
  const gaze = createGaze(canvas, {
    pixelsPerDegree: () => scene.pixelsPerDegree,
    limit: offset => {
      const { azimuth } = outdoors.at(film.at);
      return scene.nearestAzimuth(azimuth + offset) - azimuth;
    },
    changed: wake,
  });
  const things = createThings(find('#things'), { scene, press, approach, changed: wake });
  const display = createDisplays(scene, dial, wake);
  const sound = createSound(dial, things.showMusic);

  let today: Today | null = null;
  /** GitHub contributions of the last year, for the machine's counter. */
  let count: number | null = null;
  /** Seconds the film has run. */
  let seconds = 0;
  /** Seconds since the blind began to go up, or null when it is not on its way. */
  let opening: number | null = null;
  /** How far the blind is up, 0 to 1. */
  let blind = 1;
  /** A close-up hides everything, so there is nothing to draw. */
  let isCovered = false;
  let drawnAt = 0;
  let toldSoundAt = 0;
  let dusk = -1;
  let calendarShows = '';
  let markPainted: () => void;
  const firstPicture = new Promise<void>(done => (markPainted = done));

  const day: Day = {
    dial,
    data,
    film,
    get season() {
      return outdoors.leaf.season;
    },
    light: () => scene.lightIn(look(false)),
    outlook: () => scene.outlook(),
    sunAt: outdoors.sunAt,
    visit,
    play: sound.play,
    get openStage() {
      return host.openStage;
    },
    isShown: id => host.isShown(id),
    setAddress: (id, sub) => host.setAddress(id, sub),
  };
  const strip = createStrip(stripRoot, day);
  const host = createHost(find('#stages'), day, {
    doorOf: id => {
      const button = things.buttons[DOORS[id]];
      return button.hidden ? null : button;
    },
    changed: leanIn,
    waiting: id => things.wait(id && DOORS[id]),
    failed: id => things.fail(DOORS[id]),
  });

  /* The picture */

  function look(moving: boolean): SceneState {
    const moment = outdoors.at(film.at);
    return {
      ...moment,
      ...room.look(),
      azimuth: moment.azimuth + gaze.offset,
      seconds,
      glow: things.glow,
      blind,
      moving,
    };
  }

  function frame(step: number, now: number): boolean {
    raiseBlind(step);
    const isResting = host.openStage !== null || opening !== null || blind < 1;
    const isGliding = film.gliding;
    if (film.playing) seconds += step;
    if (film.step(step, isResting)) turnCalendar(true);
    const isRunning = film.playing && !isResting && !isGliding;
    const isMoving = [
      isGliding || opening !== null,
      outdoors.step(step),
      gaze.step(step),
      things.step(step),
      stepRoom(step, isRunning),
    ].includes(true);

    const state = look(isMoving || film.playing);
    showCalendar(isRunning);
    strip.show(film.at, isRunning);
    if (now - toldSoundAt > SOUND_MILLISECONDS || !isRunning) {
      sound.follow(film.at, isRunning);
      toldSoundAt = now;
    }
    darkenStrip(state);
    if (isMoving || !film.playing || now - drawnAt > PICTURE_MILLISECONDS) {
      if (scene.draw(state)) markPainted();
      drawnAt = now;
    }
    return isMoving || film.playing;
  }

  function stepRoom(step: number, isRunning: boolean): boolean {
    const { hour: hourOutside, lamp } = outdoors.at(film.at);
    const before = room.look();
    const isMoving = room.step(step, { hour: hourOf(film.at), hourOutside, seconds, lamp });
    const { dish, dog, flame } = room.look();
    const isServed = dish !== before.dish;
    if (isServed || (dog === 'dog-sleep') !== (before.dog === 'dog-sleep')) things.place(dish, dog);
    if (isServed && dish && isRunning) sound.play(dish === 'cup' ? 'clink' : 'plate', 0.35);
    things.buttons.candle.setAttribute('aria-pressed', String(flame > 0.3));
    return isMoving;
  }

  /** The strip gets darker in the evening, less so under the lamp. */
  function darkenStrip({ sun, lamp }: SceneState) {
    const now = Math.round(20 * smooth(2, -9, sun.altitude) * (1 - lamp * 0.72)) / 50;
    if (now === dusk) return;
    dusk = now;
    stripRoot.style.setProperty('--dusk', String(dusk));
  }

  function layOut() {
    scene.resize();
    table.style.setProperty('--sill', `${Math.round(scene.sill)}px`);
    const { dish, dog } = room.look();
    things.place(dish, dog);
    strip.resize();
    wake();
  }

  /* The blind */

  async function openBlind() {
    blind = 0;
    wake();
    await firstPicture;
    await Promise.race([numbers, pause(PATIENCE)]);
    opening = 0;
    wake();
  }

  /** Until there is a picture, and only if it cannot be fetched, plain links stand on the table. */
  function awaitPicture() {
    Promise.all([scene.ready, scene.prepare(outdoors.leaf.season)]).catch(() => {
      page.classList.add('unpainted');
      addEventListener('online', () => location.reload(), { once: true });
    });
    void firstPicture.then(() => {
      page.classList.remove('unpainted');
      page.classList.add('lit');
    });
  }

  function raiseBlind(step: number) {
    if (opening === null) return;
    const wasUp = blind === 1;
    opening += step;
    blind = ease((opening - 0.35) / 2.3);
    if (blind === 1 && !wasUp) things.invite();
    // The day starts to run a moment later
    if (opening > 3.9) opening = null;
  }

  /* The numbers */

  let nextTry = 0;
  async function fetchToday() {
    const answer = await data.today().catch(() => null);
    if (today) return;
    if (!answer) {
      clearTimeout(nextTry);
      nextTry = window.setTimeout(fetchToday, MINUTE);
      return;
    }
    today = answer;
    room.setMeals(answer.meals);
    strip.setToday(answer);
    sound.setReadings(answer.readings);
    wake();
  }

  async function fetchCount() {
    const code = await data.code().catch(() => null);
    if (code) count = code.total;
    wake();
  }

  /* The calendar and the seasons */

  /** What the calendar's blocks show: the day itself, or the season that has been turned to. */
  function calendarNow() {
    const { visited, leaf } = outdoors;
    if (visited !== null) return { day: dayOf(visited), season: null };
    return leaf.isToday ? { day: dayOf(film.at), season: null } : { day: leaf.day, season: leaf.season };
  }

  function showCalendar(isRunning: boolean) {
    const shown = calendarNow();
    display({ ...shown, at: film.at, count, readings: today?.readings ?? [] });
    if (shown.day === calendarShows) return;
    // Midnight went by
    if (calendarShows && isRunning && !shown.season) things.wink('calendar', 0.3);
    calendarShows = shown.day;
    const { nextLeaf } = outdoors;
    const label = shown.season ? monthName(shown.day) : dateLabel(shown.day);
    things.buttons.calendar.setAttribute(
      'aria-label',
      `Calendar, ${label}. Turn the window to ${nextLeaf.season}, ${monthName(nextLeaf.day)}`,
    );
  }

  /** The leaves turn one after another, each as soon as its painting is here. */
  let turning = Promise.resolve();
  function turnCalendar(byItself = false) {
    turning = turning.then(async () => {
      const { season } = outdoors.nextLeaf;
      if (!byItself) things.wait('calendar');
      try {
        await scene.prepare(season);
      } catch {
        if (!byItself) things.fail('calendar');
        return;
      } finally {
        if (!byItself) things.wait(null);
      }
      outdoors.turnLeaf();
      sound.play('page', byItself ? 0.3 : 0.6);
      things.wink('calendar', 0.3);
      setTimeout(() => strip.repaint(), isStill() ? 0 : 900);
      if (!byItself) say(`The window shows ${season}.`);
      prepareNextSeason();
      wake();
    });
  }

  function prepareNextSeason() {
    scene.prepare(outdoors.nextLeaf.season).catch(() => {});
  }

  let wish: number | null = null;
  function visit(at: number | null) {
    wish = at;
    const go = () => {
      if (wish !== at) return;
      outdoors.visit(at);
      wake();
    };
    if (at === null) go();
    else scene.prepare(seasonOf(dayOf(at))).then(go, () => {});
  }

  /* Touching things */

  function stageBehind(name: Touchable): StageId | null {
    const { dish } = room.look();
    switch (name) {
      case 'mat':
        return dish && DISH_STAGES[dish];
      case 'frame':
        return 'about';
      case 'machine':
        return 'code';
      case 'medals':
        return 'races';
      case 'laptop':
      case 'watch':
        return name;
      default:
        return null;
    }
  }

  function approach(name: Touchable) {
    const stage = stageBehind(name);
    if (stage) host.prepare(stage);
    if (name === 'calendar') prepareNextSeason();
  }

  function press(name: Touchable, door: HTMLElement) {
    const stage = stageBehind(name);
    if (stage) void host.open(stage, { door });
    else if (name === 'calendar') turnCalendar();
    else if (name === 'candle') {
      room.toggleCandle();
      sound.play('tick', 0.3);
    } else if (name === 'radio' || name === 'headphones') {
      sound.play('radio', 0.7);
      sound.toggleMusic();
    } else {
      room.pet();
      sound.play('pet', 0.7);
    }
    wake();
  }

  /** The table leans towards what is opened, and rests once a close-up hides it. */
  let covering = 0;
  function leanIn(open: Parameters<HostEvents['changed']>[0]) {
    clearTimeout(covering);
    isCovered = false;
    table.inert = open !== null;
    things.release();
    canvas.style.transform = open && !isStill() ? 'scale(1.14)' : '';
    if (open) {
      const { box, entry } = open;
      const x = box ? box.x + box.width / 2 : innerWidth / 2;
      const y = box ? box.y + box.height / 2 : innerHeight * 0.6;
      canvas.style.transformOrigin = `${x}px ${y}px`;
      if (entry.covers) {
        // A dish must not keep the light of a half-turned sky
        if (outdoors.visited === null) outdoors.settle();
        covering = window.setTimeout(() => (isCovered = true), isStill() ? 60 : 720);
      }
      // Its own fetch may have had more luck
      void fetchToday();
    }
    wake();
  }

  /* The keyboard and the window */

  const isShortcut = ({ metaKey, ctrlKey, altKey }: KeyboardEvent) => metaKey || ctrlKey || altKey;
  const showFocus = (event: Event) => {
    if (event instanceof KeyboardEvent && isShortcut(event)) return;
    page.classList.toggle('keys', event.type === 'keydown');
  };
  addEventListener('keydown', showFocus, true);
  addEventListener('pointerdown', showFocus, true);
  addEventListener('keydown', event => {
    if (event.key !== ' ' || event.target !== document.body || host.openStage || isShortcut(event)) return;
    event.preventDefault();
    film.toggle();
  });
  addEventListener('resize', layOut);

  // Whoever comes back after half an hour finds a table where now is no longer now
  let leftAt = document.hidden ? Date.now() : Infinity;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) leftAt = Date.now();
    else if (Date.now() - leftAt > 30 * MINUTE) location.reload();
  });

  // The picture frame has the same two links, and these cannot be seen
  for (const link of table.querySelectorAll<HTMLElement>('.words a')) link.tabIndex = -1;

  const numbers = fetchToday();
  awaitPicture();
  layOut();
  host.route();
  if (!host.openStage && !location.hash && !isStill()) void openBlind();
  void numbers.then(fetchCount);
  void pause(6000).then(prepareNextSeason);
  return day;
}
