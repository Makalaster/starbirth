import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { follow, followAt, stopFollowing, target, targetName } from '../js/follow.js';
import { H, W } from '../js/grid.js';
import { newHole } from '../js/physics/black-holes.js';
import { generate } from '../js/physics/fields.js';
import { addStar } from '../js/physics/stars.js';
import { DEFAULTS, loadSettings, settings } from '../js/settings.js';
import { resetView, view } from '../js/view.js';
import { world } from '../js/world.js';

/** Where the middle of the view is. */
const middle = () => ({ x: view.left + W / view.zoom / 2, y: view.top + H / view.zoom / 2 });

/** Let the view glide for a couple of seconds. */
function settle() {
  for (let i = 0; i < 120; i++) {
    follow(1);
  }
}

/** Fail unless the view is centered on a point. */
function assertCentered(x, y) {
  const m = middle();
  assert.ok(Math.hypot(m.x - x, m.y - y) < 0.5, `view is at ${m.x}, ${m.y}, not ${x}, ${y}`);
}

/** A round clump of stars. */
function addCluster(x, y, n = 20) {
  return Array.from({ length: n }, (_, i) =>
    addStar(x + Math.cos(i * 2.4) * 4, y + Math.sin(i * 2.4) * 4, 0.3),
  );
}

beforeEach(() => {
  loadSettings(DEFAULTS);
  generate('flat');
  stopFollowing();
  resetView();
});

test('tapping a star zooms in and keeps it in the middle as it moves', () => {
  const s = addStar(80, 90, 1);
  followAt(82, 91, 5);
  settle();
  assert.ok(view.zoom > 2);
  assertCentered(80, 90);
  for (let i = 0; i < 40; i++) {
    s.x += 0.5;
    follow(1);
  }
  assertCentered(100, 90);
});

test('tapping empty space lets go and leaves the view alone', () => {
  addStar(80, 90, 1);
  followAt(80, 90, 5);
  settle();
  const before = { ...view };
  followAt(110, 110, 5);
  follow(1);
  assert.equal(target, null);
  assert.deepEqual({ ...view }, before);
});

test('a close view keeps its zoom', () => {
  addStar(80, 90, 1);
  view.zoom = 3.5;
  followAt(80, 90, 5);
  settle();
  assert.equal(view.zoom, 3.5);
});

test('when two holes merge, the survivor is followed', () => {
  const small = newHole(80, 100, 20);
  const big = newHole(86, 100, 200);
  world.holes.push(small, big);
  followAt(79, 100, 2);
  assert.equal(target.object, small);
  small.into = big;
  follow(1);
  small.into = null;
  world.holes = [big];
  settle();
  assert.equal(target.object, big);
  assertCentered(86, 100);
});

test('a star that turns into a white dwarf is still followed; one that just fades is let go', () => {
  const [a, b] = [addStar(80, 90, 1), addStar(130, 90, 1)];
  followAt(80, 90, 5);
  world.whiteDwarfs.push({ x: 80, y: 90, vx: 0, vy: 0, m: 1, acc: 0, age: 1 });
  world.stars = world.stars.filter((s) => s !== a);
  follow(1);
  assert.equal(targetName(), 'white dwarf');
  followAt(130, 90, 5);
  world.stars = world.stars.filter((s) => s !== b);
  follow(1);
  assert.equal(target, null);
});

test('tapping a crowd follows the cluster; tapping again picks out one star, and once more goes back', () => {
  const stars = addCluster(90, 100);
  const [{ x, y }] = stars;
  followAt(x, y, 3);
  assert.equal(target.members.size, 20);
  settle();
  assertCentered(90, 100);
  followAt(x, y, 3);
  assert.equal(target.object, stars[0]);
  followAt(x, y, 3);
  assert.equal(target.members.size, 20);
});

test('a cluster is followed as it moves, and stars joining or dying do not jerk the view', () => {
  addCluster(90, 100);
  followAt(90, 100, 6);
  settle();
  for (let i = 0; i < 60; i++) {
    for (const s of world.stars) {
      s.x += 0.3;
    }
    follow(1);
  }
  assertCentered(108, 100);
  const { x } = middle();
  world.stars = world.stars.slice(5);
  for (let i = 0; i < 5; i++) {
    addStar(115, 100, 0.3);
  }
  follow(1);
  assert.ok(Math.abs(middle().x - x) < 0.2);
});

test('a cluster is let go once it has come apart', () => {
  addCluster(90, 100);
  followAt(90, 100, 6);
  follow(1);
  world.stars = world.stars.slice(0, 3);
  follow(1);
  assert.equal(target, null);
});

test('evenly spread stars are not a cluster', () => {
  for (let x = 5; x < W; x += 5) {
    for (let y = 5; y < H; y += 5) {
      addStar(x, y, 0.3);
    }
  }
  followAt(100, 100, 3);
  assert.ok(target.object);
});

test('following carries on across a wrapped edge', () => {
  settings.wrap = true;
  const s = addStar(W - 1, 100, 1);
  followAt(W - 1, 100, 3);
  settle();
  s.x = 1;
  follow(1);
  assert.equal(target.object, s);
  assert.equal(target.x, 1);
  settings.wrap = false;
});
