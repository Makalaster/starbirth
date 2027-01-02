# Working on Starbirth

A star-formation sandbox for the browser: plain ES modules, a 2D canvas, no framework and no build step. GitHub Pages
serves `main` at https://makalaster.github.io/starbirth/, so **a push to `main` is a release**. README.md explains what
everything does; this file is about how to work on it.

## Rules

- **Ask before every push**, naming what would go out. A yes covers that push only.
- **Everything must affect the simulation.** Only colors may be purely for looks. Before calling a feature or slider
  done, measure that it visibly changes something, with Drifting waves on and off. Remove controls that don't.
- New features get an on/off toggle. Anything that appears at random gets a probability slider.
- Say so when a request rests on a wrong assumption, or when there is a better way.
- Keep the panels short: a feature is one line with a toggle, and its explanation and sliders fold away behind the arrow.
- Comment what each block is for, in plain words.
- Describe Starbirth as an original simulation _inspired by_ Gaslight, never a clone or remake. Don't decompile Gaslight,
  copy from it or host its files. Keep its name out of the game itself.

## Commands

- `npm install`, then `npm start` to play it locally
- `npm run check` runs formatting, lint and tests. It must pass before every commit
- `npm run stamp` after changing the version, or adding, moving or removing a module
- `npm run artifact` bundles everything into `dist/artifact.html` for the claude.ai artifact

## Releasing

1. Raise the version in `js/version.js` and `package.json`: minor for features, patch for fixes.
2. Add what changed to `CHANGELOG.md`, in words a player would understand.
3. `npm run stamp`, `npm run format`, `npm run check`.
4. Try it in a real browser at phone size, including full screen and touch.
5. Update the artifact, let it be tried on a phone, and ask before pushing.

## How it fits together

- `js/physics/` never touches the page, so tests run it in Node. `step.js` shows a whole tick in order.
- 60 steps a second at Sim speed 1; the default speed is 3. The field is about 200 cells across, and full screen reshapes
  it to fit the window.
- Positions are in grid cells. `js/view.js` holds zoom and position, which only change the picture.
- `js/ui/gestures.js` turns touches into strokes, slides and pinches; `js/ui/tools.js` does the painting.
- `?debug` puts `window.starbirth` in the console, for stepping and measuring.
- When a change shouldn't alter the simulation, prove it: seed `Math.random`, run old and new side by side, and compare
  the fields exactly.

## Lessons already learned

- **No `backdrop-filter`.** It leaves full screen blank in Brave on Android.
- **Never load a file without its version stamp.** Browsers mix saved old files with new ones after an update and the
  page breaks. The import map in `index.html`, written by `npm run stamp`, prevents it.
- **Avoid file names like `analytics.js`.** Ad blockers refuse them, and one missing module stops the whole game.
- A module used only for its side effects still has to be imported somewhere, or it silently never runs.
- The full-screen bar holds copies of its first and last pages so it can circle round. Select real controls with
  `.fspg:not([aria-hidden])`.
- While the arrows slide the bar, scroll events describe pages it is only passing. `slideTo` in `control-bar.js` is there
  to ignore them.
- Browser storage can be blocked. Go through `js/ui/storage.js`.
- In tests, touches that start on the stats panel, the bar or a button never reach the field.

## Visit counting

`js/visits.js` counts visits and a few actions, on the public address only. If what it counts changes, update "What is
counted?" in `index.html` and "Visit counting" in `README.md` in the same change. Test it with requests intercepted, so
test visits never reach the real numbers.

## Videos

`tools/film/` films the real game with a repeatable seed. Make a contact sheet first, pick a take, then render.
