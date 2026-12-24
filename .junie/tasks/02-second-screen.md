# Task 2: the second screen

A page for a monitor that faces the crowd. It shows the top ten as photos pinned to a wall, and changes by itself when a player adds their name in the game.

## What people see

1. `wall.html` fills the screen on the same near-black background as the results screen.
2. A narrow column on the left, about a fifth of the screen, has the "Pin Drop" title with the pin as its "i", copied from the start screen, and under it the line "Listen. Turn. Take the photo." Set the title on two lines, "Pin" and "Drop", so it is big enough to read from across a room.
3. The rest of the screen is a grid of five columns and three rows. First place is a large print that covers two columns and two rows. The other nine are single prints, in order.
4. Each print looks like the ones on the results screen: white border, slight tilt, coloured pin, and a handwritten caption with the name on the left and the score in red on the right. The place number comes before the name.
5. When a new name is added in the game, the wall changes within a second without reloading. The new print drops in with the `hang` animation, and its name is red for ten seconds.
6. With no entries, the grid shows one line: "Nobody yet. The first photo goes here."
7. Nothing scrolls, overlaps or gets cut off at 1920 by 1080 or at 1280 by 720, with ten entries, with one or with none. Long names and wide photos shrink to fit their cell.

## How to build it

- New files: `wall.html` next to `index.html`, `src/wall.ts` and `src/wall.css`.
- Import the same `@fontsource` files in `src/wall.ts` that `src/main.ts` imports. Without them the wall falls back to plain system fonts.
- Move the `:root` colours, the `.pin` rule and the `.hand` rule from `src/style.css` into a new `src/shared.css`, and import that file in both `src/main.ts` and `src/wall.ts`.
- The game and the wall are two windows of the same browser on one computer. Read the list with `readEntries` from `src/topTen.ts`, and read it again on the window's `storage` event when the key is `pindrop.topTen` or `null`. Export the key from `src/topTen.ts` instead of repeating it.
- Work out which entry is new with a pure function in `src/topTen.ts`:

```ts
/** The entry that is in `after` but not in `before`, or undefined if nothing was added. */
export function addedEntry(before: readonly Entry[], after: readonly Entry[]): Entry | undefined;
```

  Two entries are the same when `name`, `score` and `at` all match.
- In `bestPhoto` in `src/results.ts`, keep the photo at its full size of 600 by 400 instead of shrinking it, because first place is shown large. Entries that were saved with smaller photos must still show.
- Names go on the page with `textContent`. Only set an image's `src` from `photo` when it starts with `data:image/jpeg`.
- Add `wall.html` as a second page in `vite.config.js`, next to the settings already there, so that `npm run build` makes both: `rolldownOptions: { input: ['index.html', 'wall.html'] }` inside `build`.
- On the game's start screen, add a plain link after "Softer flash" that says "Open the second screen" and opens `wall.html` in a new tab.
- Add a short "Second screen" section to `README.md`, and add the new files to the list in `.junie/AGENTS.md`.
- Leave the sound, the arena, the people, the scoring and `src/game.ts` alone.

## Tests

Add to `tests/topTen.test.ts`:

- `addedEntry` finds a new entry in the middle of the list
- it finds a new entry when the list was full and another one dropped out
- it returns undefined when nothing changed

## Finished when

- `npm test`, `npm run typecheck` and `npm run build` all pass, and `dist` holds both `index.html` and `wall.html`.
- With the game and the wall open side by side, a name added in the game appears on the wall without touching it.
