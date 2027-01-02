# Changelog

Versions follow [semantic versioning](https://semver.org): the first number goes up when settings saved by older versions stop working, the second when something is added or changed, and the third for fixes alone.

## 1.6.0 (2027-01-01)

- New **Capture distance** slider, in the Objects tab under Pulsars, then Black holes devour pulsars. Turn it down and pulsars drift past all but the nearest holes; turn it up and a hole reels them in from across the field. It starts at 80, which is how far holes always reached.

## 1.5.1 (2027-01-01)

- The controls now fade out only in full screen. Outside full screen they always stay in view. The switch in the Look tab is now called **Fade out controls in full screen**.

## 1.5.0 (2027-01-01)

- New **Presets** on the Play tab and the full-screen bar: Calm nebula, Nova storm, Spiral galaxy, Drifting ribbons, Black hole feast and Star graveyard. One tap sets up the whole simulation and starts a new field, and each button says what to expect. Standard brings back the usual simulation, and Back to my settings undoes it all.
- "Cull red giants" is now **Red giants**, off by default. Turn it on to see medium stars swell up and redden before they die. It means the opposite of the old switch, and your saved settings are converted, so nothing changes in them.
- The settings sections you leave open are still open next time.
- Report an issue shows only on the official site, not in copies of the project.
- New **Tint stars to match the palette** switch in the Look tab, off by default. Stars take the gas colors you picked, from cool gas for the coolest stars to hot gas for the hottest.
- New visitors start at Sim speed 3 instead of 2. Saved settings keep their own speed. If it stutters on your phone, turn Sim speed down in the Play tab.
- New **Fade out the controls** switch in the Look tab, off by default. After 2 to 60 seconds without input, everything but the field fades away. Any touch, key or mouse movement brings it back.
- The public site now also counts which presets are started. The Save tab still says exactly what is counted and how to turn it off.

## 1.4.0 (2026-12-31)

- Tap a star, black hole or other object in Move mode to follow it as it drifts. If it merges or turns into something else, the view stays with the result.
- Tap a crowd of stars to follow the whole cluster. Tap again to pick out one star, or tap empty space or drag to let go.

## 1.3.0 (2026-12-31)

- Pinch to zoom in and slide around the field, or use the mouse wheel in full screen and Move mode.
- New **Paint** and **Move** switch: in Move, dragging slides the view instead of painting.
- Drag outward with the Black hole tool to choose the hole's size. Bigger holes are heavier and pull harder, up to about the mass of all the gas in a new field. A tap still makes the standard one.
- Very big black holes no longer starve while there is still gas around them.

## 1.2.2 (2026-12-29)

- Starbirth has its own repository, https://github.com/Makalaster/starbirth. The address of the game is the same, and Report an issue leads to the new repository.

## 1.2.1 (2026-12-26)

- The footer's link about visit counting now opens the explanation. It seemed to do nothing when the Save tab was already open.

## 1.2.0 (2026-12-25)

- Added a Report an issue link below the page and in the README, with short forms for problems, slowness and ideas.
- Added a Ko-fi link below the page and in the README.
- The public site now counts visits and five actions with GoatCounter, without cookies. The Save tab says exactly what is counted and has a switch to turn it off.

## 1.1.1 (2026-12-25)

- Fixed the page breaking for returning visitors just after an update, when their browser mixed new files with saved old ones.

## 1.1.0 (2026-12-25)

- Shorter settings panels. Black holes, pulsars and the rest have their own Objects tab, and each feature is one line with an arrow that unfolds its details and options.
- The list of full-screen controls folds into groups that show how many are on.
- Fixed the full-screen bar's title flickering when changing pages with the arrows.
- Swiping past the last page of the full-screen bar circles round to the first, and the other way.
- Removed the Gravity frequency slider, which made no visible difference. Saves that include it still load.

## 1.0.0 (2026-12-24)

The first numbered version. Everything before it was unnumbered.

- The field stays in view while the settings scroll.
- The stats panel folds down to the star count.
- The version is shown at the bottom of the Save tab.

## Before 1.0.0 (2026-12-17 to 2026-12-24)

Starbirth had no version numbers yet, so these changes are listed by the day they reached the public site.

### 2026-12-24

- Objects now act on each other. Blasts and beams push things around, white holes push each other away, and nebula shells flatten where they meet.
- Pulsars, white dwarfs and close stars can merge. White dwarfs steal gas from passing stars, and pulsars tear white dwarfs apart. Each of these has its own switch, and the random ones have chance sliders.
- Magnetars show their field lines.

### 2026-12-23

- New **Drifting waves** switch in the Gas tab, off by default. Heat from young stars pushes long ribbons of gas across the field, lighting new stars as they go.
- A reset field stays calm until you paint on it, even with Drifting waves on.
- Fixed novas pushing gas slightly off center, and the quad tree overlay.

### 2026-12-22

- New **Remove** mode, so the paint tools can take away as well as add.
- New **Eddies** slider: slow whirls that stir gas and heat into swirls.
- Gas fades smoothly between thick clouds and empty space, and heat keeps its colors instead of turning the whole field hot or cold.
- New Swell rate and Burn rate sliders, and a **Thin gas keeps clumping** switch that keeps stars forming as the gas runs out.
- Fixed gas being lost when stars died and at the edges of the field.
- The simulation takes about 40% less time per step, with no visible change.

### 2026-12-21

- Stars are made from the gas around them and give it back when they die. The new **Gas per star** slider sets how much.
- Jets from newborn stars plough gas into clumps that can form more stars, and planetary nebulae are real expanding shells that can do the same.
- Black holes eat more, swirl and wobble as they merge, bend and eat nebula shells, and swallow white dwarfs.
- Black and white holes glow violet as they collide, and the heavier one now survives with what is left of its mass. Evenly matched ones still destroy each other.
- Fixed very large black holes being drawn with their edges cut off.
- "Hot gas swells" and "Stars burn gas" are now separate switches.
- Gas dissipation is now called **Gas spreading**, since it never removed any gas.
- White holes are dimmer, and white dwarfs are round glowing points.

### 2026-12-20

- Fixed full screen going blank in Brave on Android, and the field hiding behind the browser's toolbars.
- Vortex pressure runs from -150 to 150 and sets which way the center vortex spins and how strongly. 0 turns it off.
- Each object's sliders and options now sit under its switch, and the list of full-screen controls is grouped.
- Quasar jets are rarer, with a slider for how hard a black hole must feed to fire them.
- If something goes wrong, the game keeps running and shows the error. Tapping the stats panel shows details that help track problems down.

### 2026-12-19

- Stars move. Gravity pulls them toward dense gas and they swing through the filaments.
- Heat stays where it lands and spreads outward, so stars clear growing holes and novas send rings through the gas.
- New objects, each with its own switch: planetary nebulae, white dwarfs and their supernovae, jets from newborn stars, quasar jets and magnetars.
- Black holes tear pulsars apart, white holes spin them back up, and a black hole that reaches a white hole destroys them both.
- Black holes die early if they go hungry or swallow 90% of all matter. An optional switch lets you click one to collapse it.
- Separate sliders for the center vortex and the vortices around stars.
- New **Randomize settings** button, with Undo.
- Settings are remembered in your browser between visits. You can turn this off or clear them in the Save tab.
- The default mix of star types has more A, F and G stars, and each type has its own lifetime.
- Nova energy rises more gently along its slider.
- The screen stays on in full screen, and star glow is on by default. Both can be switched off.
- Fixed a big slowdown with Wrap edges on.

### 2026-12-18

- New **Black hole** tool. Holes pull in gas and stars, grow, and burst when their time runs out. They can also form on their own, drift across the field and merge.
- New **Big Bang** field: a lumpy fireball that expands and cools into a web of gas.
- White holes and pulsars.
- Full screen, with pages of controls you can swipe, customize and fold away.
- Choose from 1 to 8 spiral arms.
- The simulation runs at the same speed on every screen. It used to run faster on screens that refresh more often.

### 2026-12-17

- The first public version: paint heat, gas and stars onto a nebula, a starfield or a galactic bar, and watch stars form, explode and set off more.
- Choose the mix of star types, pick your own colors or a palette, and copy your settings as text to keep them.
- Later that day: vortices that wind gas into a spiral galaxy or whirl it around each star, much bigger novas, and a Reset that clears the field to calm, flat gas.
- Later that day: buttons to go back to the last settings you loaded, or to the defaults.
