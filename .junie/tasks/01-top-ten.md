# Task 1: names and the top ten

After a run, let players put their name on a top ten that this computer remembers.

## What the player sees

1. The results screen appears exactly as it does now.
2. If the score is above zero and makes the top ten, a small form appears under the summary line: a text field labelled "Your name" and a button that says "Pin it up". The field takes up to 12 characters and gets the focus.
3. Pressing Enter or the button adds them to the list and hides the form. An empty name is saved as "Nobody".
4. The top ten is shown under the buttons: place, name and score. The player's new entry is in red.
5. "Play again" and "Back to start" work at any time, with or without a name.

## How to build it

Make a new file, `src/topTen.ts`, with no page code in it:

```ts
export interface Entry {
  name: string;
  score: number;
  /** When it was set, as an ISO date. */
  at: string;
  /** Their best photo from the run, as a JPEG data URL. */
  photo: string;
}

export const MAX_ENTRIES = 10;
export function makesTheList(entries: readonly Entry[], score: number): boolean;
export function addEntry(entries: readonly Entry[], entry: Entry): Entry[];
export function readEntries(): Entry[];
export function saveEntries(entries: readonly Entry[]): void;
```

- `addEntry` returns a new list, highest score first, with ten entries at most. When two scores are equal, the one set first stays above.
- Store the list in `localStorage` under `pindrop.topTen`. If it is missing or damaged, `readEntries` returns an empty list.
- `photo` is the print with the most points, shrunk to 300 by 200 pixels, JPEG quality 0.8. A second screen will use it later.

Then connect it:

- Add the form and an ordered list to `#sheet` in `index.html`.
- Show, fill and hide them from `src/results.ts`.
- Style them in `src/style.css`. The field and button are at least 44px high, and the field's text is at least 16px.
- Leave `src/bestScore.ts` as it is.

## Tests

In `tests/topTen.test.ts`, with `localStorage` replaced by `vi.stubGlobal`:

- entries are sorted highest first
- an eleventh entry pushes out the lowest
- equal scores keep the earlier one above
- a score of zero never makes the list
- a score lower than all ten doesn't make a full list
- damaged storage gives an empty list

## Finished when

- `npm test` and `npm run typecheck` pass.
- A name entered after a run is still in the list after reloading the page.
- The results screen has no sideways scrolling at 390 pixels wide.
