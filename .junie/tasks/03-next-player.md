# Task 3: ready for the next player

At a booth, people walk away in the middle of things. The game has to get itself ready for whoever comes next, without anyone from the team touching it.

## What people see

1. In the middle of a game, if nobody touches anything for 20 seconds, the game goes back to the start screen by itself.
2. On the results screen, if nobody touches anything for 30 seconds, a line appears beside the buttons: "Back to the start in 10". It counts down once a second. At zero, the game goes back to the start screen.
3. Moving the mouse, clicking, tapping, scrolling or pressing any key makes the line disappear and starts the 30 seconds again.
4. If the player typed a name but walked away before pressing "Pin it up", the game saves their score for them just before it leaves. If the name box is empty, nothing is saved.
5. The "Back to start" button now says "Next player". It does the same as before.
6. Going back to the start turns "Softer flash" off again. The top ten and the best score stay.
7. Nothing happens on the start screen, however long it waits.

## How to build it

- New file `src/idle.ts` with the rules as a pure function, so they can be tested without waiting:

```ts
export type Screen = 'start' | 'playing' | 'results';

/** What to do after a number of seconds without anyone touching the game. */
export function whenQuiet(screen: Screen, seconds: number): { leave: boolean; countdown?: number };
```

  `countdown` is only there while the line should show, as a whole number from 10 down to 1. `leave` is true once the time is up.
- Count the quiet seconds in `frame()` in `src/main.ts`, using the same `seconds` that the game uses, and set them back to 0 whenever somebody does something. Listen on `window` for `pointermove`, `pointerdown`, `wheel`, `keydown` and `input`.
- A mouse on a wobbly table sends tiny moves all day. A `pointermove` only counts when the pointer is more than 5 pixels away from where it last counted.
- Leaving always goes through `goHome()` in `src/main.ts`, the same as the button and the Escape key. That is also the place to turn "Softer flash" off: untick `#soft` and set `stage.softFlash` to false.
- In `src/results.ts`, take the saving part out of `submitTopTen` and export it as `pinUpTypedName()`. The button and the automatic save both use it. The automatic save must do nothing when the box is empty or hidden.
- Put the line in `index.html` as `<p id="leaving" hidden></p>`, in the same row as the buttons. Change its text only when the number changes. Leave `aria-live` off, so a screen reader doesn't read out every second.
- Use the size and colour of `#record` for the line.
- Leave the sound, the arena, the people, the scoring, `src/game.ts` and the second screen alone.

## Tests

New file `tests/idle.test.ts`:

- the start screen never leaves, even after an hour
- a game stays after 19.9 seconds and leaves after 20
- the results show nothing before 30 seconds, "10" at 30 seconds, "1" at 39.5 seconds, and leave at 40
- a game never shows a countdown

## Also

- Add a short "At an event" section to `README.md` that explains points 1, 2 and 4 in two or three sentences.
- Add `src/idle.ts` to the list in `.junie/AGENTS.md`.

## Finished when

- `npm test`, `npm run typecheck` and `npm run build` all pass.
- Leaving the results screen alone shows the countdown and then the start screen, and the next player gets the practice again.
