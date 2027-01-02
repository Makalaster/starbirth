/**
 * Touch and mouse input on the field.
 *
 * One finger or the mouse paints. In Move mode it slides the view, and a tap follows an object or a star cluster. Two fingers pinch to zoom and slide in either
 * mode. With the Black hole tool, dragging outward sets the hole's size.
 */
import { canvas, stage } from '../render/canvas.js';
import { followAt, holdView, stopFollowing, target, targetName, zoomFollowed } from '../follow.js';
import { W } from '../grid.js';
import { placeView, resetView, toGrid, view } from '../view.js';
import { $ } from './dom.js';
import { waking } from './fade.js';
import { cancelHole, endStroke, moving, moveStroke, startStroke, whenMovingChanges } from './tools.js';

/** How long a first finger waits before it paints, in case a second is about to land for a pinch. */
const PINCH_WAIT = 70;

/** Moving this far, in screen pixels, means a stroke rather than a pinch, so painting starts at once; in Move mode, a slide rather than a tap. */
const STROKE_START = 8;

/** How far off a tap may be and still follow something, in screen pixels: more for a finger than for the mouse. */
const TAP_REACH = { touch: 18, mouse: 10 };

/** Fingers (or the mouse) on the field: where each is now, by pointer id. */
const down = new Map();

/** What the current touch is doing: null, 'waking', 'waiting', 'painting', 'tapping', 'sliding', 'pinching' or 'done'. */
let action = null;

/** A first finger that hasn't started painting yet: where and when it landed, and the timer that starts it. */
let waiting = null;

/**
 * A press that hasn't moved yet, in Move mode or while the interface was faded out: where it landed on screen, and for
 * Move mode where on the grid and how far off it may be.
 */
let tap = null;

/** What a slide or pinch holds on to: the grid position under it, and for a pinch its starting width and zoom. */
let grip = null;

/** Is a finger or the mouse button down on the field? The field keeps drawing smoothly while it is. */
export const isTouching = () => down.size > 0;

/** A point on screen as fractions of the canvas's width and height. */
function onCanvas({ clientX, clientY }) {
  const r = canvas.getBoundingClientRect();
  return [(clientX - r.left) / r.width, (clientY - r.top) / r.height];
}

/** Grid position of a point on screen. */
const gridAt = (point) => toGrid(...onCanvas(point));

/** Start the stroke that was waiting. It makes up for the time it waited, so a quick tap paints as much as ever. */
function startWaiting() {
  clearTimeout(waiting.timer);
  startStroke(gridAt(waiting.point), performance.now() - waiting.since);
  waiting = null;
  action = 'painting';
}

/** Middle of the first two fingers, and how far apart they are. */
function pinchShape() {
  const [a, b] = down.values();
  return {
    middle: { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 },
    width: Math.max(10, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)),
  };
}

/** A press in Move mode: a tap if it lifts again in place, or a slide once it moves. */
function startTap(point, pointerType) {
  action = 'tapping';
  const cellsPerPixel = W / view.zoom / canvas.getBoundingClientRect().width;
  tap = { point, at: gridAt(point), reach: (TAP_REACH[pointerType] ?? TAP_REACH.touch) * cellsPerPixel };
}

/** Hold the view by one finger, letting go of anything it was following. */
function startSlide(point) {
  stopFollowing();
  action = 'sliding';
  grip = { at: gridAt(point) };
}

/** Zoom around a point of the canvas, or around whatever is being followed. */
function zoomTo(zoom, at, point) {
  if (target) {
    zoomFollowed(zoom);
  } else {
    placeView(zoom, at, ...point);
  }
}

/** Turn whatever one finger was doing into a pinch. */
function startPinch() {
  if (action === 'waiting') {
    clearTimeout(waiting.timer);
    waiting = null;
  } else if (action === 'painting') {
    cancelHole();
    endStroke();
  }
  holdView(false);
  const { middle, width } = pinchShape();
  action = 'pinching';
  grip = { at: gridAt(middle), width, zoom: view.zoom };
}

stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,#fsbar,#fsPill,#stats,#errBox') || (e.pointerType === 'mouse' && e.button)) {
    return;
  }
  stage.setPointerCapture(e.pointerId);
  const point = { clientX: e.clientX, clientY: e.clientY };
  down.set(e.pointerId, point);

  // Painting on a view that slides along underneath would smear, so it waits until the stroke is done
  holdView(!moving);
  if (down.size === 2) {
    startPinch();
  } else if (down.size > 2) {
    return;
  } else if (waking) {
    // A tap only brings the interface back, so it can't leave a mark by accident. A drag is meant for the field.
    action = 'waking';
    tap = { point };
  } else if (moving) {
    startTap(point, e.pointerType);
  } else if (e.pointerType === 'touch') {
    action = 'waiting';
    waiting = { point, since: performance.now(), timer: setTimeout(startWaiting, PINCH_WAIT) };
  } else {
    action = 'painting';
    startStroke(gridAt(point));
  }
});

stage.addEventListener('pointermove', (e) => {
  if (!down.has(e.pointerId)) {
    return;
  }
  const point = { clientX: e.clientX, clientY: e.clientY };
  down.set(e.pointerId, point);
  if (
    action === 'waiting' &&
    Math.hypot(point.clientX - waiting.point.clientX, point.clientY - waiting.point.clientY) > STROKE_START
  ) {
    startWaiting();
  }
  if (
    action === 'tapping' &&
    Math.hypot(point.clientX - tap.point.clientX, point.clientY - tap.point.clientY) > STROKE_START
  ) {
    startSlide(point);
  }
  if (
    action === 'waking' &&
    Math.hypot(point.clientX - tap.point.clientX, point.clientY - tap.point.clientY) > STROKE_START
  ) {
    if (moving) {
      startSlide(point);
    } else {
      action = 'painting';
      startStroke(gridAt(tap.point));
    }
  }
  if (action === 'painting') {
    moveStroke(gridAt(point));
  } else if (action === 'sliding') {
    placeView(view.zoom, grip.at, ...onCanvas(point));
  } else if (action === 'pinching') {
    const { middle, width } = pinchShape();
    zoomTo((grip.zoom * width) / grip.width, grip.at, onCanvas(middle));
  }
  showView();
});

/** A finger lifted, or the browser took it over. */
function release(e) {
  if (!down.delete(e.pointerId)) {
    return;
  }
  const cancelled = e.type === 'pointercancel';
  if (action === 'waiting') {
    if (cancelled) {
      clearTimeout(waiting.timer);
      waiting = null;
    } else {
      startWaiting();
    }
  }
  if (action === 'painting') {
    if (cancelled) {
      cancelHole();
    }
    endStroke();
  }
  if (action === 'tapping' && !cancelled) {
    followAt(tap.at.x, tap.at.y, tap.reach);
  }
  if (action === 'pinching' && down.size < 2) {
    // The finger left over from a pinch slides the view in Move mode. In Paint it does nothing, so it can't leave a mark.
    // Nor does it while following, or lifting one finger just before the other would let go.
    if (moving && down.size && !target) {
      startSlide([...down.values()][0]);
    } else {
      action = 'done';
    }
  } else if (action === 'pinching') {
    startPinch();
  }
  if (!down.size) {
    action = grip = tap = null;
    holdView(false);
  }
  showView();
}

stage.addEventListener('pointerup', release);

stage.addEventListener('pointercancel', release);

// The wheel zooms in full screen and in Move mode. Otherwise it scrolls the page, unless it is a trackpad pinch,
// which browsers report as the wheel with Ctrl held.
stage.addEventListener(
  'wheel',
  (e) => {
    if (e.target.closest('#fsbar,#stats') || !(moving || stage.classList.contains('fs') || e.ctrlKey)) {
      return;
    }
    e.preventDefault();
    const amount = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomTo(view.zoom * Math.exp(-amount * (e.ctrlKey ? 0.01 : 0.0015)), gridAt(e), onCanvas(e));
    showView();
  },
  { passive: false },
);

/** Change an element's text, only if it is different, since this runs every frame. */
function setText(id, text) {
  if ($(id).textContent !== text) {
    $(id).textContent = text;
  }
}

/** Show the badge while the view is zoomed, following or in Move mode, so none of them can be forgotten. */
export function showView() {
  const zoomed = view.zoom > 1.005;
  // The first part is left out where there is no room for it (see style.css)
  const a = target?.members ? '' : target && targetName().startsWith('o') ? 'an ' : 'a ';
  setText('viewDoing', target ? `Following ${a}` : '');
  setText(
    'viewWhat',
    (target ? targetName() : moving ? 'Move' : 'Zoom') +
      (zoomed ? ` ${view.zoom.toFixed(1)}×` : target ? '' : ': tap to follow, pinch to zoom'),
  );
  $('viewBadge').hidden = !zoomed && !moving && !target;
  $('viewReset').hidden = !zoomed && !target;
}

/** Go back to the whole field. */
export function showWholeField() {
  stopFollowing();
  resetView();
  showView();
}

$('viewReset').onclick = showWholeField;

whenMovingChanges(showView);

showView();
