/**
 * Following: keeps the view on one object, or on a group of stars, as it moves. It only moves the view and never
 * changes the simulation.
 */
import { spectralClass } from './config.js';
import { H, N, W, shortest } from './grid.js';
import { holeRadius } from './physics/black-holes.js';
import { whiteHoleRadius } from './physics/white-holes.js';
import { MAX_ZOOM, placeView, view } from './view.js';
import { world } from './world.js';

/** Radius within which stars count as one cluster, in cells. */
const CLUSTER_R = 9;

/** A star that has joined stays until it is this many times further out, so stars at the edge don't flicker in and out. */
const CLUSTER_LEAVE = 1.4;

/** Fewest stars that make a cluster, and how many times more crowded than the rest of the field it has to be. */
const CLUSTER_MIN = 8;
const CLUSTER_CROWD = 2;

/** A cluster that shrinks below this many stars has come apart. */
const CLUSTER_KEEP = 4;

/** Zoom to go to when following starts from further out than this. */
const FOLLOW_ZOOM = 2.5;

/** Oldest, in ticks, that something can be and still count as what the followed object just turned into. */
const NEWBORN = 12;

/**
 * What is being followed, or null. x and y are where it is now. `object` is a single object, with `heir` what it would
 * become part of if it vanished; `members` instead holds a cluster's stars and where each was last frame.
 */
export let target = null;

/** Zoom that following is heading for. */
let zoomGoal = 1;

/** How far the middle of the view still is from the target. It shrinks to nothing, so the view glides over. */
let offX = 0;
let offY = 0;

/** Is something else, such as a stroke, holding the view still? */
let held = false;

const distance = (o, x, y) => Math.hypot(shortest(o.x - x, W), shortest(o.y - y, H));

/** Everything that can be followed by itself, apart from ordinary stars. */
const specials = () => [...world.holes, ...world.whites, ...world.pulsars, ...world.magnetars];

/** Is this object still on the field? */
const exists = (o) => world.stars.includes(o) || world.whiteDwarfs.includes(o) || specials().includes(o);

/** How far an object reaches from its middle, in cells. */
function radiusOf(o) {
  if (world.holes.includes(o)) {
    return holeRadius(o);
  }
  return world.whites.includes(o) ? whiteHoleRadius(o) : 1;
}

/** The object nearest to a point, measured from its edge, if any is within reach. */
function nearest(list, x, y, reach) {
  let best = null;
  let least = reach;
  for (const o of list) {
    const d = distance(o, x, y) - radiusOf(o);
    if (d < least) {
      least = d;
      best = o;
    }
  }
  return best;
}

/**
 * Middle of the stars around a point. Those closest to the point count most, so it settles on the thickest knot rather
 * than halfway between two. Offsets are taken from the point, so that wrapped edges work.
 */
function middleOf(stars, x, y) {
  let total = 1e-9;
  let dx = 0;
  let dy = 0;
  for (const s of stars) {
    const ox = shortest(s.x - x, W);
    const oy = shortest(s.y - y, H);
    const weight = Math.max(0, 1 - (ox * ox + oy * oy) / (CLUSTER_R * CLUSTER_R));
    total += weight;
    dx += ox * weight;
    dy += oy * weight;
  }
  return { x: x + dx / total, y: y + dy / total };
}

/** The cluster around a point: slides toward where stars are thickest. Null if they are no thicker than elsewhere. */
export function clusterAt(x, y) {
  let c = { x, y };
  let stars = [];
  for (let k = 0; k < 8; k++) {
    stars = world.stars.filter((s) => distance(s, c.x, c.y) < CLUSTER_R);
    if (!stars.length) {
      return null;
    }
    c = middleOf(stars, c.x, c.y);
  }
  const usual = (world.stars.length / N) * Math.PI * CLUSTER_R * CLUSTER_R;
  if (distance(c, x, y) > CLUSTER_R * 1.5 || stars.length < Math.max(CLUSTER_MIN, CLUSTER_CROWD * usual)) {
    return null;
  }
  return { ...c, members: new Map(stars.map((s) => [s, { x: s.x, y: s.y }])) };
}

/** Start gliding from the current view to wherever the target is. */
function startGlide() {
  offX = shortest(view.left + W / view.zoom / 2 - target.x, W);
  offY = shortest(view.top + H / view.zoom / 2 - target.y, H);
}

/** Follow a single object. */
function followObject(o) {
  target = { object: o, x: o.x, y: o.y, r: radiusOf(o), heir: null, since: 0 };
}

/**
 * A tap at a grid position. It follows what is there, or lets go if nothing is. Pulsars and holes come first. A star in
 * a crowd stands for its cluster; tapping inside a cluster already being followed picks out the single star, and
 * tapping that star again goes back to the cluster. `reach` is how far off a tap may be, in cells.
 */
export function followAt(x, y, reach) {
  const special = nearest(specials(), x, y, reach * 1.4);
  const star = special ? null : nearest([...world.stars, ...world.whiteDwarfs], x, y, reach);
  if (!special && !star) {
    stopFollowing();
    return;
  }
  const inside = target && distance(target, x, y) < CLUSTER_R * CLUSTER_LEAVE;
  const single = special || (inside && star !== target.object);
  const cluster = single ? null : clusterAt(star.x, star.y);
  if (cluster) {
    target = { ...cluster, r: CLUSTER_R, since: 0 };
  } else {
    followObject(special || star);
  }
  // Zoomed out there is nowhere for the view to go, so move in. A view that is already close stays as it is
  zoomGoal =
    view.zoom < 1.5 ? Math.min(FOLLOW_ZOOM, Math.max(1.5, Math.min(W, H) / (target.r * 5))) : view.zoom;
  startGlide();
}

/** Let go. The view stays where it is. */
export function stopFollowing() {
  target = null;
}

/** Hold the view still, such as while painting, or let it catch up again. */
export function holdView(v) {
  if (held && !v && target) {
    startGlide();
  }
  held = v;
}

/** Zoom while staying on the target. */
export function zoomFollowed(zoom) {
  zoomGoal = Math.min(MAX_ZOOM, Math.max(1, zoom));
  view.zoom = zoomGoal;
}

/** Is the view still gliding into place? */
export const isGliding = () =>
  target !== null && !held && (Math.hypot(offX, offY) > 0.05 || Math.abs(zoomGoal - view.zoom) > 0.005);

/** What takes the place of an object that has vanished: the one it merged with, or what it left behind. */
function successor() {
  const { heir, x, y } = target;
  if (heir && exists(heir)) {
    return heir;
  }
  const newborn = [...specials(), ...world.whiteDwarfs].filter((o) => o.age <= NEWBORN);
  return nearest(newborn, x, y, 4);
}

/** Find a single object again, or what it has become. Lets go if it is gone. */
function trackObject() {
  if (!exists(target.object)) {
    const next = successor();
    if (!next) {
      stopFollowing();
      return;
    }
    const { x, y, since } = target;
    followObject(next);
    target.since = since;
    // Glide from the old place to the new one
    offX += shortest(x - next.x, W);
    offY += shortest(y - next.y, H);
  }
  const o = target.object;
  target.x = o.x;
  target.y = o.y;
  target.r = radiusOf(o);
  target.heir = o.into || o.cw || o.cb || (o.pair && (o.pair.a === o ? o.pair.b : o.pair.a)) || null;
}

/**
 * Move with a cluster. Its middle goes the way its stars went on average, and only slowly corrects for stars that joined
 * or left, so a birth or a nova never makes the view jump.
 */
function trackCluster(f) {
  const { members } = target;
  const near = [];
  let n = 0;
  let dx = 0;
  let dy = 0;
  for (const s of world.stars) {
    const was = members.get(s);
    if (was) {
      dx += shortest(s.x - was.x, W);
      dy += shortest(s.y - was.y, H);
      n++;
    }
  }
  if (!n) {
    stopFollowing();
    return;
  }
  target.x += dx / n;
  target.y += dy / n;
  for (const s of world.stars) {
    if (distance(s, target.x, target.y) < CLUSTER_R * (members.has(s) ? CLUSTER_LEAVE : 1)) {
      near.push(s);
    }
  }
  if (near.length < CLUSTER_KEEP) {
    stopFollowing();
    return;
  }
  const middle = middleOf(near, target.x, target.y);
  const k = 1 - 0.97 ** f;
  target.x += (middle.x - target.x) * k;
  target.y += (middle.y - target.y) * k;
  target.members = new Map(near.map((s) => [s, { x: s.x, y: s.y }]));
}

/** Keep the view on the target. Runs once a frame; `f` is the frame's length in 60ths of a second. */
export function follow(f) {
  if (!target) {
    return;
  }
  target.since += f;
  if (target.members) {
    trackCluster(f);
  } else {
    trackObject();
  }
  if (!target || held) {
    return;
  }
  const left = 0.88 ** f;
  offX *= left;
  offY *= left;
  const zoom = zoomGoal * (view.zoom / zoomGoal) ** left;
  placeView(zoom, { x: target.x + offX, y: target.y + offY }, 0.5, 0.5);
}

/** What each star class looks like, in the order of SPECTRAL_CLASSES. */
const STAR_NAMES = [
  'blue star',
  'blue-white star',
  'white star',
  'pale star',
  'yellow star',
  'orange star',
  'red dwarf',
];

/** What is being followed, in words. */
export function targetName() {
  if (target.members) {
    return `${target.members.size} stars`;
  }
  const o = target.object;
  for (const [list, name] of [
    [world.holes, 'black hole'],
    [world.whites, 'white hole'],
    [world.pulsars, 'pulsar'],
    [world.magnetars, 'magnetar'],
    [world.whiteDwarfs, 'white dwarf'],
  ]) {
    if (list.includes(o)) {
      return name;
    }
  }
  return o.giant ? 'red giant' : STAR_NAMES[spectralClass(o.T)];
}
