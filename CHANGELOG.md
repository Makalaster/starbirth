# Changelog

Versions follow [semantic versioning](https://semver.org): the first number goes up when settings
saved by older versions stop working, the second when something is added or changed, and the third
for fixes alone.

## 1.5.1 (unreleased)

- The controls now fade out only in full screen. Outside full screen they always stay in view. The
  switch in the Look tab is now called **Fade out controls in full screen**.

## 1.5.0 (2027-01-01)

- New **Presets** on the Play tab and the full-screen bar: Calm nebula, Nova storm, Spiral galaxy,
  Drifting ribbons, Black hole feast and Star graveyard. One tap sets up the whole simulation and
  starts a new field, and each button says what to expect. Standard brings back the usual simulation, and
  Back to my settings undoes it all.
- "Cull red giants" is now **Red giants**, off by default. Turn it on to see medium stars swell up and
  redden before they die. It means the opposite of the old switch, and your saved settings are
  converted, so nothing changes in them.
- The settings sections you leave open are still open next time.
- Report an issue shows only on the official site, not in copies of the project.
- New **Tint stars to match the palette** switch in the Look tab, off by default. Stars take the gas
  colors you picked, from cool gas for the coolest stars to hot gas for the hottest.
- New visitors start at Sim speed 3 instead of 2. Saved settings keep their own speed. If it stutters
  on your phone, turn Sim speed down in the Play tab.
- New **Fade out the controls** switch in the Look tab, off by default. After 2 to 60 seconds without
  input, everything but the field fades away. Any touch, key or mouse movement brings it back.
- The public site now also counts which presets are started. The Save tab still says exactly what is
  counted and how to turn it off.

## 1.4.0 (2026-12-31)

- Tap a star, black hole or other object in Move mode to follow it as it drifts. If it merges or
  turns into something else, the view stays with the result.
- Tap a crowd of stars to follow the whole cluster. Tap again to pick out one star, or tap empty space
  or drag to let go.

## 1.3.0 (2026-12-31)

- Pinch to zoom in and slide around the field, or use the mouse wheel in full screen and Move mode.
- New **Paint** and **Move** switch: in Move, dragging slides the view instead of painting.
- Drag outward with the Black hole tool to choose the hole's size. Bigger holes are heavier and pull
  harder, up to about the mass of all the gas in a new field. A tap still makes the standard one.
- Very big black holes no longer starve while there is still gas around them.

## 1.2.2 (2026-12-29)

- Starbirth has its own repository, https://github.com/Makalaster/starbirth. The address of the game
  is the same, and Report an issue leads to the new repository.

## 1.2.1 (2026-12-26)

- The footer's link about visit counting now opens the explanation. It seemed to do nothing when the
  Save tab was already open.

## 1.2.0 (2026-12-25)

- Added a Report an issue link below the page and in the README, with short forms for problems,
  slowness and ideas.
- Added a Ko-fi link below the page and in the README.
- The public site now counts visits and five actions with GoatCounter, without cookies. The Save tab
  says exactly what is counted and has a switch to turn it off.

## 1.1.1 (2026-12-25)

- Fixed the page breaking for returning visitors just after an update, when their browser mixed new
  files with saved old ones.

## 1.1.0 (2026-12-25)

- Shorter settings panels. Black holes, pulsars and the rest have their own Objects tab, and each
  feature is one line with an arrow that unfolds its details and options.
- The list of full-screen controls folds into groups that show how many are on.
- Fixed the full-screen bar's title flickering when changing pages with the arrows.
- Swiping past the last page of the full-screen bar circles round to the first, and the other way.
- Removed the Gravity frequency slider, which made no visible difference. Saves that include it
  still load.

## 1.0.0 (2026-12-24)

The first numbered version. Everything before it was unnumbered.

- The field stays in view while the settings scroll.
- The stats panel folds down to the star count.
- The version is shown at the bottom of the Save tab.
