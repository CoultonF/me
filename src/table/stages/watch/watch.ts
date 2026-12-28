/* The watch face, activities and Loop on a wrist over the table. */
import type { Day } from '../../day';
import { el, isStill, loadFont, say } from '../../dom';
import { clamp } from '../../math';
import type { Stage } from '../../stage';
import { createDialOfActivities, describeActivities, localStart } from './activities';
import { createControls, SCREENS, type Screen } from './controls';
import { circle } from './drawing';
import { createGlucose } from './glucose';
import { createArm } from './motion';
import './watch.css';

export async function createStage(day: Day): Promise<Stage> {
  const [today, activities] = await Promise.all([day.data.today(), day.data.activities(), loadFont('600 120px Rubik')]);
  const { workouts } = activities;
  const dial = createDialOfActivities(activities);
  const glucose = createGlucose(today);
  const description = el('p.vh');
  const wrist = createArm(day, seconds => controls.scroll(seconds));
  const controls = createControls(wrist, { screen: () => screen, show, page, step, inspect, pickWorkout, scrub });
  let screen: Screen = '';
  let workout = -1;
  let requestedWeek = false;
  let skyTimer = 0,
    announceTimer = 0;
  let stopListening: () => void;

  function display() {
    const { face } = wrist;
    face.fillStyle = '#000';
    face.fillRect(0, 0, 318, 378);
    if (!screen) glucose.drawFace(face);
    else if (screen === 'activities') dial.draw(face, workout);
    else glucose.drawLoop(face);
    SCREENS.forEach((name, i) => circle(face, 159 + (i - 1) * 19, 353, 4.9, name === screen ? '#fff' : '#57575a'));
  }
  function describe() {
    if (!screen) return glucose.faceDescription;
    if (screen === 'activities') return describeActivities(activities, workouts[workout]);
    return glucose.describe();
  }
  function inspectLabel() {
    if (screen === 'activities') {
      if (workout >= 0) return 'Show the year';
      const first = workouts[dial.first];
      return first ? 'Inspect ' + first.name : null;
    }
    return screen === 'loop' ? glucose.inspectLabel : null;
  }
  function visit() {
    const selected = workouts[workout];
    wrist.visit(selected ? localStart(selected) : screen === 'loop' ? glucose.at : null);
  }
  function update(spin = false) {
    display();
    controls.update(glucose.label, inspectLabel());
    clearTimeout(announceTimer);
    clearTimeout(skyTimer);
    announceTimer = window.setTimeout(
      () => {
        description.textContent = describe();
        say(description.textContent);
      },
      spin ? 350 : 80,
    );
    if (spin && !isStill()) skyTimer = window.setTimeout(visit, 145);
    else visit();
  }
  function loadWeek() {
    if (requestedWeek) return;
    requestedWeek = true;
    void day.data.week().then(
      readings => {
        glucose.extend(readings);
        if (day.openStage === 'watch' && screen === 'loop') {
          display();
          controls.update(glucose.label, inspectLabel());
        }
      },
      // The crown can still browse today. Coming back to Loop asks again.
      () => {
        requestedWeek = false;
      },
    );
  }
  function show(next: Screen, write = true) {
    screen = next;
    workout = -1;
    glucose.reset();
    if (screen === 'loop') loadWeek();
    update();
    if (write) day.setAddress('watch', screen);
  }
  function route(sub: string) {
    show(SCREENS.find(name => name === sub) ?? '', false);
  }
  function page(delta: number) {
    show(SCREENS[(SCREENS.indexOf(screen) + delta + SCREENS.length) % SCREENS.length]!);
  }
  function spin(delta: number) {
    wrist.tick(delta);
    update(true);
  }
  function step(delta: number) {
    if (!screen) {
      show(delta < 0 ? 'activities' : 'loop');
      wrist.tick(delta);
      return;
    }
    if (screen === 'activities') {
      const next = workout < 0 ? dial.first : clamp(workout + delta, 0, workouts.length - 1);
      if (next === workout) return;
      workout = next;
    } else if (!glucose.step(delta)) return;
    spin(delta);
  }
  function inspect() {
    if (workout >= 0 || glucose.at !== null) show(screen);
    else if (screen === 'activities') step(-1);
    else if (glucose.step(-1)) spin(-1);
    else step(1);
  }
  function pickWorkout(x: number, y: number) {
    const index = dial.nearest(x, y);
    if (index < 0) return false;
    workout = index;
    spin(1);
    return true;
  }
  function scrub(x: number, hop: number) {
    if (screen !== 'loop' || !glucose.scrub(x, hop)) return false;
    spin(hop || 1);
    return true;
  }
  function key({ key }: KeyboardEvent) {
    if (key === 'ArrowRight' || key === 'ArrowLeft') page(key === 'ArrowRight' ? 1 : -1);
    else if (key === 'ArrowUp' || key === 'ArrowDown') step(key === 'ArrowUp' ? 1 : -1);
    else if (screen && (key === 'PageDown' || key === 'PageUp')) {
      step((key === 'PageUp' ? 1 : -1) * (screen === 'activities' ? 10 : glucose.pageSize));
    } else if (screen && (key === 'Home' || key === 'End')) {
      if (screen === 'activities') {
        if (!workouts.length) return true;
        workout = key === 'Home' ? 0 : workouts.length - 1;
      } else if (!glucose.jump(key === 'Home')) return true;
      spin(1);
    } else return false;
    wrist.cancelHint();
    return true;
  }
  return {
    mount(root) {
      root.replaceChildren(wrist.arm, description);
    },
    open({ sub }) {
      glucose.sync(day.data.current ?? today, day.film.at, day.film.live);
      wrist.open();
      route(sub);
      stopListening = controls.listen();
    },
    tick() {
      glucose.sync(day.data.current ?? today, day.film.at, day.film.live);
      if (screen === 'activities' || glucose.at !== null) return;
      display();
      controls.update(glucose.label, inspectLabel());
      description.textContent = describe();
    },
    resize: wrist.resize,
    route,
    key,
    close(now) {
      stopListening();
      clearTimeout(announceTimer);
      clearTimeout(skyTimer);
      description.textContent = '';
      return wrist.close(now);
    },
  };
}
