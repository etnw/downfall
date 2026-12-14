// From engine events to things to show and hear. Pure, no DOM access.
//
// The engine applies an action at once. The screen follows a little later:
// it keeps its own picture of the board (the "view") and replays the events
// of the action step by step. When all steps are done the view equals the
// engine state again.

import { norm } from '../engine/angles.js';

export const DEFAULT_TIMING = {
  msPerDegree: 5, // wheel rotation
  moveMs: 140, // a chip changing place
  // When keys are held down, steps pile up. Each waiting step adds this much speed.
  backlogBoost: 0.6,
  maxSpeed: 12,
};

// The view: wheel angles and chip places as currently shown.
// Same shape as the engine state, plus transit (the chip that is moving now).
export function viewFromState(state) {
  return {
    wheels: state.wheels.slice(),
    sides: state.sides.map((side) => ({
      chutes: { left: side.chutes.left.slice(), right: side.chutes.right.slice() },
      slots: side.slots.map((slots) => slots.slice()),
      tray: side.tray.slice(),
    })),
    transit: null,
  };
}

// Apply one engine event to the view. Events that move nothing are ignored.
export function applyEvent(view, event) {
  if (event.type === 'wheel_rotated') {
    view.wheels[event.wheel - 1] = event.angle;
    return;
  }
  if (event.type !== 'chip_moved') return;
  const side = view.sides[event.side - 1];
  if (event.from.type === 'chute') {
    const queue = side.chutes[event.from.chute];
    const i = queue.indexOf(event.chip);
    if (i >= 0) queue.splice(i, 1);
  } else {
    side.slots[event.from.wheel - 1][event.from.slot] = null;
  }
  if (event.to.type === 'tray') side.tray.push(event.chip);
  else side.slots[event.to.wheel - 1][event.to.slot] = event.chip;
}

// Turn the events of one action into steps for the animator.
// viewSide is the player (1 or 2) whose side is on screen: chips of the other
// side are never shown, but their hand-overs are still heard.
// viewSides replaces it when more than one side is on screen (two players
// side by side: [1, 2]). Then every chip move is shown, and the end of the
// game has one sound: the win tune for a finished game, the lose tune for a
// chip out of order.
// With farTick true (the mode with a hidden side) every chip event of the
// other side sounds the same: a tick when it happens, also for the tray, so
// that the sound does not tell where the chip went.
// Steps:
//   { kind: 'rotate', wheel, delta, toAngle, duration, cue }  sub-steps merged
//   { kind: 'move', event, visible, duration, cue, cueAt }     a chip changes place
//   { kind: 'event', event, cue }                              everything else
// cue is a sound name or null: 'click', 'tick', 'tray', 'win', 'lose'.
// With keyStep true the first rotation carries the click of the key step.
export function buildSteps(events, { viewSide = 1, viewSides = null, timing = DEFAULT_TIMING, keyStep = false, farTick = false } = {}) {
  const sides = viewSides || [viewSide];
  const both = sides.length > 1;
  const steps = [];
  let clicked = !keyStep;
  for (const event of events) {
    if (event.type === 'wheel_rotated') {
      const last = steps[steps.length - 1];
      if (last && last.kind === 'rotate' && last.wheel === event.wheel && Math.sign(last.delta) === Math.sign(event.delta)) {
        last.delta += event.delta;
        last.toAngle = event.angle;
        last.duration = Math.abs(last.delta) * timing.msPerDegree;
      } else {
        steps.push({
          kind: 'rotate',
          wheel: event.wheel,
          delta: event.delta,
          toAngle: event.angle,
          duration: Math.abs(event.delta) * timing.msPerDegree,
          cue: clicked ? null : 'click',
        });
        clicked = true;
      }
    } else if (event.type === 'chip_moved') {
      const visible = sides.includes(event.side);
      const toTray = event.to.type === 'tray' && (visible || !farTick);
      steps.push({
        kind: 'move',
        event,
        visible,
        duration: visible ? timing.moveMs : 0,
        cue: toTray ? 'tray' : 'tick',
        // A hand-over is heard when the chip starts to fall, the tray when it lands.
        cueAt: toTray ? 'end' : 'start',
      });
    } else {
      let cue = null;
      if (both) {
        if (event.type === 'win' && event.reason === 'finished') cue = 'win';
        if (event.type === 'loss' && event.reason === 'wrong_order') cue = 'lose';
      } else {
        if (event.type === 'win' && event.player === viewSide) cue = 'win';
        if (event.type === 'loss' && event.player === viewSide) cue = 'lose';
      }
      steps.push({ kind: 'event', event, cue });
    }
  }
  return steps;
}

// Plays steps against a view. Time is passed in by the caller (advance), so
// this runs the same in a browser and in a test.
// hooks: onCue(name) for sounds, onEvent(event, step) when an event has been shown.
export class Animator {
  constructor(view, { timing = DEFAULT_TIMING, onCue = null, onEvent = null } = {}) {
    this.view = view;
    this.timing = timing;
    this.onCue = onCue;
    this.onEvent = onEvent;
    this.queue = [];
    this.current = null; // { step, elapsed, startAngle }
    this.fast = false;
  }

  get idle() {
    return this.current === null && this.queue.length === 0;
  }

  enqueue(steps) {
    this.queue.push(...steps);
    if (this.fast) this.finish();
  }

  // Replace the view (after undo, redo of nothing, restart). Drops all steps.
  reset(view) {
    this.view = view;
    this.queue = [];
    this.current = null;
  }

  // Speed factor: faster while steps are waiting.
  speed() {
    const waiting = this.queue.length;
    return Math.min(this.timing.maxSpeed, 1 + waiting * this.timing.backlogBoost);
  }

  // Move time forward by dt milliseconds.
  advance(dt) {
    let budget = dt * this.speed();
    let guard = 0;
    while (guard++ < 100000) {
      if (this.current === null) {
        if (this.queue.length === 0) return;
        this._start(this.queue.shift());
      }
      const c = this.current;
      const left = c.step.duration - c.elapsed;
      if (budget < left) {
        c.elapsed += budget;
        this._progress(c, c.elapsed / c.step.duration);
        return;
      }
      budget -= Math.max(0, left);
      this._complete(c);
      this.current = null;
    }
  }

  // Show everything that is waiting at once.
  finish() {
    if (this.current !== null) {
      this._complete(this.current);
      this.current = null;
    }
    while (this.queue.length > 0) {
      const c = this._start(this.queue.shift());
      this._complete(c);
      this.current = null;
    }
  }

  _cue(name) {
    if (name && this.onCue) this.onCue(name);
  }

  _start(step) {
    const c = { step, elapsed: 0, startAngle: 0 };
    if (step.kind === 'rotate') {
      c.startAngle = this.view.wheels[step.wheel - 1];
      this._cue(step.cue);
    } else if (step.kind === 'move') {
      if (step.cueAt === 'start') this._cue(step.cue);
      if (step.visible && step.duration > 0) {
        const e = step.event;
        this.view.transit = { chip: e.chip, side: e.side, from: e.from, to: e.to, t: 0 };
      }
    }
    if (step.duration === undefined) step.duration = 0;
    this.current = c;
    return c;
  }

  _progress(c, p) {
    const step = c.step;
    if (step.kind === 'rotate') this.view.wheels[step.wheel - 1] = norm(c.startAngle + step.delta * p);
    else if (step.kind === 'move' && this.view.transit) this.view.transit.t = p;
  }

  _complete(c) {
    const step = c.step;
    if (step.kind === 'rotate') {
      this.view.wheels[step.wheel - 1] = step.toAngle;
      return;
    }
    if (step.kind === 'move') {
      this.view.transit = null;
      applyEvent(this.view, step.event);
      if (step.cueAt === 'end') this._cue(step.cue);
      if (this.onEvent) this.onEvent(step.event, step);
      return;
    }
    this._cue(step.cue);
    if (this.onEvent) this.onEvent(step.event, step);
  }
}
