import assert from 'node:assert/strict';
import test from 'node:test';
import { K } from '../js/constants.js';
import { H, W } from '../js/grid.js';
import { massOfRadius, radiusOfMass } from '../js/physics/black-holes.js';
import { MAX_ZOOM, placeView, resetView, toGrid, view } from '../js/view.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test('zooming keeps the point under the fingers in place', () => {
  resetView();
  const at = toGrid(0.4, 0.6);
  placeView(2.5, at, 0.4, 0.6);
  const now = toGrid(0.4, 0.6);
  near(now.x, at.x);
  near(now.y, at.y);
});

test('the view stays inside the field, and zoom inside its limits', () => {
  resetView();
  placeView(2, { x: 0, y: 0 }, 1, 1);
  assert.deepEqual(toGrid(0, 0), { x: 0, y: 0 });
  placeView(2, { x: W, y: H }, 0, 0);
  assert.deepEqual(toGrid(1, 1), { x: W, y: H });
  placeView(99, { x: 50, y: 50 }, 0.5, 0.5);
  assert.equal(view.zoom, MAX_ZOOM);
  placeView(0.2, { x: 50, y: 50 }, 0.5, 0.5);
  assert.deepEqual({ ...view }, { zoom: 1, left: 0, top: 0 });
});

test("a black hole's mass and radius convert both ways", () => {
  near(massOfRadius(radiusOfMass(K.bhM0)), K.bhM0);
  near(radiusOfMass(massOfRadius(K.bhDragMax)), K.bhDragMax);
});
