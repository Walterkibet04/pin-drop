# Task 4: the crowd sees every photo

While someone is playing, the second screen shows each photo the moment it is taken, big enough to read from across a room. That is what makes people stop and watch.

## What people see

1. When the player catches someone, the second screen flashes and the photo appears in the middle, large, in front of the wall. It looks like the other prints: white border, slight tilt, red pin, and a handwritten caption with the disguise on the left ("Office plant") and the points in red on the right ("840").
2. The verdict is written above the photo in red handwriting, tilted by 3 degrees like in the game: "Front page!", "Off centre", "Too soon".
3. When someone reaches the trophy, the photo of that moment appears the same way, with the verdict "They got the trophy" and 0 points.
4. While a photo is up, the wall behind it dims to a quarter of its brightness.
5. The photo stays for 2.6 seconds, then drops off the bottom of the screen and the wall comes back. If another photo arrives first, it replaces the one that is up.
6. After the last photo, the total appears in the middle, very large, with the headline under it, such as "All six on film". It stays for 5 seconds.
7. If the player quits, walks away or starts again, whatever is up disappears at once.
8. With "Softer flash" on in the game, or when the computer asks for reduced motion, the second screen doesn't flash.
9. Practice photos and misses don't appear.
10. At 1920 by 1080 and at 1280 by 720, the verdict and the photo together take about 80% of the height, and nothing is cut off.

## How to build it

- New file `src/live.ts`. It wraps a `BroadcastChannel` called `pindrop.live`, which carries messages between windows of the same browser with no server and no connection:

```ts
export type LiveMessage =
  | { kind: 'photo'; photo: string; name: string; verdict: string; points: number; soft: boolean }
  | { kind: 'total'; total: number; headline: string }
  | { kind: 'clear' };

export function tellTheWall(message: LiveMessage): void;
export function onLiveMessage(listener: (message: LiveMessage) => void): void;

/** Checks something that arrived from another window before anything uses it. */
export function isLiveMessage(value: unknown): value is LiveMessage;
```

  When the browser has no `BroadcastChannel`, the first two do nothing. `onLiveMessage` passes on only what `isLiveMessage` accepts, and a photo has to start with `data:image/jpeg`.
- In `src/game.ts`, make only these changes:
  - `keepPrint` gets the verdict as its last argument, and sends the photo as a JPEG at 0.8 quality, with the name from `INTRUDERS` and `soft` from `stage.softFlash`.
  - `finishRun` sends the total, with the headline from `caughtHeadline` in `src/rules.ts`.
  - `start` and `goHome` send `clear`.
- In `wall.html`, add `<section id="live" hidden></section>` after `</main>`. It covers the whole screen, in front of the wall.
- In `src/wall.ts`, use the same code to build a print on the wall and a live print, instead of having it twice. Keep one timer, and stop it whenever a new message arrives.
- In `src/wall.css`, size everything with `--u`, like the rest of that file. The photo is about 46 of those units wide and the verdict about 7 high.
- Text goes on the page with `textContent`.
- Leave the sound, the arena, the people, the scoring and the top ten alone.

## Tests

New file `tests/live.test.ts` for `isLiveMessage`:

- it accepts one good message of each kind
- it refuses `null`, a string, an unknown kind, a photo from a web address, and points that aren't a number

## Also

- Add two sentences about this to the "Second screen" section of `README.md`.
- Add `src/live.ts` to the list in `.junie/AGENTS.md`.

## Finished when

- `npm test`, `npm run typecheck` and `npm run build` all pass.
- With the game and the second screen open in two windows, every photo in a run appears on the second screen, then the total, and then the wall comes back.
