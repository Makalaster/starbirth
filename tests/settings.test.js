import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { SLIDERS } from '../js/config.js';
import { DEFAULTS, SETTINGS_VERSION, loadSettings, settings, upgradeSettings } from '../js/settings.js';

beforeEach(() => loadSettings(DEFAULTS));

test('defaults survive a save and load unchanged', () => {
  loadSettings(JSON.parse(JSON.stringify(DEFAULTS)));
  assert.deepEqual(settings, DEFAULTS);
});

test('the oldest saves are upgraded', () => {
  const o = upgradeSettings({ vortexG: 2, vmode: 'stars', gasDiss: 0.15, cooling: 0.0003, vortexP: 1 });
  assert.equal(o.vortexS, 2);
  assert.equal(o.vortexG, 0);
  assert.equal(o.gasDiss, 100);
  assert.equal(o.cooling, 5);
  assert.equal(o.vortexP, 20);
  assert.equal(o.waves, false);
  assert.equal(o.sv, SETTINGS_VERSION);
});

test('current saves are not upgraded twice', () => {
  const o = upgradeSettings({ sv: SETTINGS_VERSION, vortexP: -50, gasDiss: 200, waves: true });
  assert.equal(o.vortexP, -50);
  assert.equal(o.gasDiss, 200);
  assert.equal(o.waves, true);
});

test('saved full-screen bars with paint tools gain the Remove button', () => {
  assert.deepEqual(upgradeSettings({ sv: 3, fsItems: ['tool:heat', 'step'] }).fsItems, [
    'tool:heat',
    'erase',
    'step',
  ]);
});

test('Cull red giants becomes Red giants, with the opposite meaning', () => {
  assert.equal(DEFAULTS.redGiants, false);
  loadSettings({ sv: 4, cull: false, fsItems: ['step', 'tg:cull', 'tg:wrap'] });
  assert.equal(settings.redGiants, true);
  assert.deepEqual(settings.fsItems, ['step', 'tg:redGiants', 'tg:wrap']);
  loadSettings({ sv: 4, cull: true });
  assert.equal(settings.redGiants, false);

  // Loading the result again must not flip it back.
  loadSettings({ sv: 4, cull: false });
  loadSettings(JSON.parse(JSON.stringify(settings)));
  assert.equal(settings.redGiants, true);
  assert.ok(!('cull' in settings));
});

test('full-screen bars nobody has rearranged gain the presets', () => {
  const before = DEFAULTS.fsItems.filter((id) => !id.startsWith('preset:'));
  assert.ok(before.length < DEFAULTS.fsItems.length);
  assert.deepEqual(upgradeSettings({ sv: 5, fsItems: before }).fsItems, DEFAULTS.fsItems);
  assert.deepEqual(upgradeSettings({ sv: 5, fsItems: ['step'] }).fsItems, ['step']);
  assert.deepEqual(upgradeSettings({ sv: 6, fsItems: before }).fsItems, before);
});

test('saved settings keep their own speed when the default changes', () => {
  assert.equal(DEFAULTS.speed, 3);
  loadSettings({ ...DEFAULTS, sv: 4, speed: 2 });
  assert.equal(settings.speed, 2);
});

test('bad values cannot get into the settings', () => {
  loadSettings({
    sv: SETTINGS_VERSION,
    cooling: -5,
    nova: 1e9,
    gravity: 'x',
    cLow: 'javascript:alert(1)',
    mixM: -3,
    fsItems: ['tool:heat', 'nonsense'],
    unknown: 1,
  });
  assert.equal(settings.cooling, SLIDERS.cooling.min);
  assert.equal(settings.nova, SLIDERS.nova.max);
  assert.equal(settings.gravity, DEFAULTS.gravity);
  assert.equal(settings.cLow, DEFAULTS.cLow);
  assert.equal(settings.mixM, 0);
  assert.deepEqual(settings.fsItems, ['tool:heat']);
  assert.ok(!('unknown' in settings));
});
