/**
 * Which part of the field is in view: how far it is zoomed in, and where. Only the picture changes; the simulation
 * always runs on the whole field.
 */
import { H, W, onGridResize } from './grid.js';

/** Closest zoom. The gas is only as sharp as the grid, so going further just shows blur. */
export const MAX_ZOOM = 4;

/** Zoom (1 shows the whole field) and the grid position at the top left of the view. */
export const view = { zoom: 1, left: 0, top: 0 };

/** Keep the view inside the field. */
function clampView() {
  view.left = Math.min(W - W / view.zoom, Math.max(0, view.left));
  view.top = Math.min(H - H / view.zoom, Math.max(0, view.top));
}

/** Show the whole field. */
export function resetView() {
  view.zoom = 1;
  view.left = view.top = 0;
}

// Entering or leaving full screen changes the field's shape, so an old position would no longer mean the same place.
onGridResize(resetView);

/** Grid position of a point on screen, given as fractions of the canvas's width and height. */
export const toGrid = (fx, fy) => ({
  x: view.left + (fx * W) / view.zoom,
  y: view.top + (fy * H) / view.zoom,
});

/** Zoom, and place the view so that grid position `at` sits under the point (fx, fy) of the canvas. */
export function placeView(zoom, at, fx, fy) {
  view.zoom = Math.min(MAX_ZOOM, Math.max(1, zoom));
  view.left = at.x - (fx * W) / view.zoom;
  view.top = at.y - (fy * H) / view.zoom;
  clampView();
}
