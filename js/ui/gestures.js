/**
 * Touch and mouse input on the field.
 *
 * One finger or the mouse paints, or slides the view in Move mode. Two fingers pinch to zoom and slide in either
 * mode. With the Black hole tool, dragging outward sets the hole's size.
 */
import { canvas, stage } from '../render/canvas.js';
import { placeView, resetView, toGrid, view } from '../view.js';
import { $ } from './dom.js';
import { cancelHole, endStroke, moving, moveStroke, startStroke, whenMovingChanges } from './tools.js';

/** How long a first finger waits before it paints, in case a second is about to land for a pinch. */
const PINCH_WAIT = 70;

/** Moving this far, in screen pixels, means a stroke rather than a pinch, so painting starts at once. */
const STROKE_START = 8;

/** Fingers (or the mouse) on the field: where each is now, by pointer id. */
const down = new Map();

/** What the current touch is doing: null, 'waiting', 'painting', 'sliding', 'pinching' or 'done'. */
let action = null;

/** A first finger that hasn't started painting yet: where and when it landed, and the timer that starts it. */
let waiting = null;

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

/** Hold the view by one finger. */
function startSlide(point) {
  action = 'sliding';
  grip = { at: gridAt(point) };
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
  if (down.size === 2) {
    startPinch();
  } else if (down.size > 2) {
    return;
  } else if (moving) {
    startSlide(point);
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
  if (action === 'painting') {
    moveStroke(gridAt(point));
  } else if (action === 'sliding') {
    placeView(view.zoom, grip.at, ...onCanvas(point));
  } else if (action === 'pinching') {
    const { middle, width } = pinchShape();
    placeView((grip.zoom * width) / grip.width, grip.at, ...onCanvas(middle));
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
  if (action === 'pinching' && down.size < 2) {
    // The finger left over from a pinch slides the view in Move mode. In Paint it does nothing, so it can't leave a mark.
    if (moving && down.size) {
      startSlide([...down.values()][0]);
    } else {
      action = 'done';
    }
  } else if (action === 'pinching') {
    startPinch();
  }
  if (!down.size) {
    action = grip = null;
  }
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
    placeView(view.zoom * Math.exp(-amount * (e.ctrlKey ? 0.01 : 0.0015)), gridAt(e), ...onCanvas(e));
    showView();
  },
  { passive: false },
);

/** Show the badge while the view is zoomed or in Move mode, so neither can be forgotten. */
export function showView() {
  const zoomed = view.zoom > 1.005;
  $('viewBadge').hidden = !zoomed && !moving;
  $('viewText').textContent =
    (moving ? 'Move' : 'Zoom') + (zoomed ? ` ${view.zoom.toFixed(1)}×` : ': pinch or scroll to zoom');
  $('viewReset').hidden = !zoomed;
}

/** Go back to the whole field. */
export function showWholeField() {
  resetView();
  showView();
}

$('viewReset').onclick = showWholeField;

whenMovingChanges(showView);

showView();
