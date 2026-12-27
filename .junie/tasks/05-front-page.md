# Task 5: your own front page

A great photo already gets "Front page!" in red pencil. Now the player really gets one: a newspaper front page with their best photo, made for sharing. It has a page of its own, `page.html`, which opens from a link.

The photo isn't in the link. A photo depends on a few numbers: who was there, how far away, and where the camera was pointing. The link carries those numbers and `page.html` takes the same photo again. Nothing is uploaded and there is no server.

`05-front-page.jpg`, next to this file, shows how a finished one looks.

## What people see

1. After a run, the results page has one more button after "Next player": "See your front page". It opens `page.html` in a new tab. Once the player has pinned up their name, the page has their name on it.
2. `page.html` shows the front page as one picture on the dark background: as wide as the phone, at most 540 pixels. On a phone of 390 by 844, the picture and both buttons fit without scrolling.
3. Under the picture are "Share it" and "Beat 4,820", with the score from the link. Under those, small and grey: "Send this to a friend and they play against your score."
4. "Share it" opens the phone's own share menu with the picture, the link, and this sentence: "I guarded a trophy in the dark and got 4,820. Can you beat that?" If the browser can't share pictures, the button says "Save it" and downloads `pin-drop-front-page.jpg`.
5. "Beat 4,820" goes to the game, at `./#beat=4820.Walter`. The game learns to read that in the next task.
6. An empty or broken link shows "This front page got lost in the post." and a button, "Play Pin Drop".

## The words

The best photo is the one with the most points. If nobody was caught, use the last photo.

| Best photo | Headline, on two lines |
|---|---|
| stripes | Burglar came / dressed as one |
| box | Box found / with feet |
| ghost | Ghost caught / on film |
| plant | Office plant / tries to leave |
| coat | Tall man is / two people |
| cloud | Cloud arrested / indoors |
| nobody was caught | Trophy gone / by morning |

- Caption: "Stopped 2.6 metres from the trophy. Photo by Walter." If nobody was caught: "The last anyone saw of the trophy. Photo by Walter."
- Story, all six caught: "The trophy is safe this morning. Night guard Walter heard six people coming in the dark and photographed every one of them."
- Story, one to five caught: "Night guard Walter heard them coming in the dark and photographed four of the six. The other two got as far as the trophy." With five caught, it's "The other one".
- Story, nobody caught: "Six people walked in last night. Night guard Walter was listening, he says. The trophy has not been seen since."
- Without a name, "Night guard Walter" becomes "The night guard" ("the night guard" inside a sentence), and the caption ends in "Photo by the night guard." Leave out "he says" and end that sentence with "was listening."
- The date in words: "Saturday 26 December 2026".

## How to build it

**`src/frontPage.ts`**: the link and the words, as pure functions.

```ts
/** Everything needed to take the same photo again. Angles in radians, distances in metres. */
export interface Shot {
  who: IntruderId;
  bearing: number;
  distance: number;
  turn: number;
  sway: number;
  heading: number;
  cat?: { bearing: number; distance: number };
}

export interface FrontPage {
  shot: Shot;
  caught: number;
  total: number;
  /** Empty when the player didn't give one. */
  name: string;
  /** 2026-12-26 */
  date: string;
}

/** The part after the #. */
export function writeLink(page: FrontPage): string;
export function readLink(text: string): FrontPage | undefined;
export function wordsFor(page: FrontPage): { headline: [string, string]; date: string; caption: string; story: string };
```

- The link is short, because it becomes a code to scan in the next task: `5.-170.275.0.50.-185...6.4820.20261226.Walter`. In order: who, bearing, distance, turn, sway, heading, the cat's bearing and distance (both empty without a cat), caught, total, date, name. Bearings and the heading are whole tenths of a degree, distances whole centimetres, turn and sway whole hundredths. The name comes last, through `encodeURIComponent`, and may have dots in it.
- "Who" is the place in this list: stripes, box, ghost, plant, coat, cloud. Write the list out in this file with a comment that its order can't change, or old links would show the wrong person. Import only the type from `people.ts`, so the tests don't load three.js.
- `readLink` gets text from outside, so it returns `undefined` unless every part makes sense: angles within 180 degrees, distances from 0.3 to 20 metres, sway from -1 to 1, caught from 0 to 6, total from 0 to 6,000, a date that exists, and a name of at most 12 characters.

**`src/stage.ts`**

- Remember what `placePerson` and `placeCat` were given, and forget it when they are hidden. `takePhoto` keeps it, with the heading, as `lastShot`.
- Move the part of `takePhoto` that lights, draws and develops the picture into a private `expose(heading, brightness)`. Showing the photo, the white flash and the timer stay in `takePhoto`.
- New `retake(shot: Shot): void`: hides everyone, puts the people in the shot back and calls `expose`. No flash.
- `resize` gets a third, optional argument for the pixel ratio. `print` gets an optional width, 600 as now.
- `print` measures with `window.innerWidth`. Use the width that `resize` was given, because on `page.html` the stage isn't the size of the window.

**`src/press.ts`**: `drawFrontPage(page: FrontPage, photo: HTMLCanvasElement): HTMLCanvasElement` prints it on a canvas of 1080 by 1350. The font is Schibsted Grotesk. Everything is `#161213` on `#f3f1ec` unless it says otherwise, and "at" gives the left edge and the baseline of the text.

| What | Weight, size, letter spacing | At |
|---|---|---|
| "P", the pin, "n Drop" | 900, 112, -5.6 | 46, 125. The pin is the one in `index.html` with a dark needle, 97.4 high, top at 40.5, 2.2 to the left of where the P ends. "n Drop" starts 28.2 after the left edge of the pin |
| "Late edition", then the date | 500, 25 | right edge 1034, baselines 97 and 130 |
| Line | | 46, 157, size 988 by 7 |
| Headline | 900, 138, -7 | 46, baselines 299 and 421 |
| Photo | | 0, 461, size 1080 by 668. The print is 720 high, so leave out 41 at the top and 11 at the bottom |
| Caption | 500, 23, in `#5b5453` | 46, 1163 |
| Score, such as "4,820" | 900, 148, -8.1 | 46, 1310 |
| Story, wrapped between words | 500, 27 | starts 34 after the score, may run to 1034, lines 35.6 apart, last baseline 1307 |

Some browsers can't set letter spacing on a canvas. Write a small function that measures and places one letter at a time, and doesn't tighten before or after a space.

**`page.html`, `src/page.ts`, `src/page.css`**

- Load both fonts with `document.fonts.load` before drawing, or the first visitor gets a front page in Arial.
- Use `stage.resize(1560, 1040, 1)` and `print(1080)`. The stage's own canvases stay off the page.
- An empty sheet of the right size and colour holds the place until the picture is ready.
- iPhones only open the share menu straight after a tap, so make the JPEG before the button can be pressed. If someone closes the menu, do nothing.
- Give the picture `role="img"` and a label with the headline and the story.
- Add `page.html` to `vite.config.js`.

**`src/results.ts` and `src/game.ts`**: each `Print` also keeps its `shot`, from `stage.lastShot`. The link on the results page is an `<a>` that looks like the "Next player" button.

Leave the sound, the arena, the people, the scoring, the top ten and the second screen alone.

## Tests

New file `tests/frontPage.test.ts`:

- a front page written to a link and read again is the same, give or take the rounding, with a cat and without
- names with a dot, a space, an accent and an emoji survive
- a link with a 12-letter name stays under 100 characters
- `readLink` refuses an empty link, plain words, a missing part, someone who doesn't exist, a distance of 0, a total of 99999, 31 February, a name of 40 characters and broken `%` codes
- the right headline for each disguise and for nobody caught
- the story for six, five, four and nobody caught, with a name and without

## Also

- A short "Front page" section in `README.md`.
- The new files in the list in `.junie/AGENTS.md`.

## Finished when

- `npm test`, `npm run typecheck` and `npm run build` all pass.
- After a run, "See your front page" opens the same photo as the best one on the results page, with the right score, name and headline.
