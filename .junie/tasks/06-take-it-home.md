# Task 6: take it home, and dare a friend

Task 5 made the front page. This task gets it to people:

- At a booth, the player scans a code on the results screen and the front page opens on their own phone.
- A friend who gets a front page can press "Beat 4,820" and play against that score.

## What people see

**The code to scan**

1. On a wide screen (the results layout that starts at 960 pixels wide), a new block sits under the buttons. On the left is a code to scan, dark on a paper-coloured square. Beside it, in bold, "Take your front page home", and under that "Scan it with your phone, or open it here." The words "open it here" are a link that opens the front page in a new tab.
2. On a wide screen the "See your front page" button isn't shown, because the block replaces it. On a phone it is the other way round: the button, and no code.
3. When the player pins up their name, the code changes with the link.
4. The code always holds a public address, even when the game runs from `localhost` or with no connection. Otherwise a phone couldn't open it.

**The dare**

5. A link such as `./#beat=4820.Walter` adds a note to the start screen, between the paragraph and the buttons: "Walter got 4,820. Beat that." It is in red pencil: the handwriting, red, tilted by 3 degrees like the verdicts. Without a name it says "Your friend got 4,820. Beat that."
6. After the run, a note in the same red pencil sits above the headline on the results:
   - "You beat Walter by 320."
   - "Level with Walter."
   - "Walter is still 610 ahead."

   Without a name it's "your friend", or "Your friend" at the start of a sentence.
7. "Play again" keeps the dare. "Next player" and the automatic return to the start forget it and take `#beat=…` out of the address.
8. A dare that makes no sense is ignored and the game starts as usual: `#beat=abc`, a score of 0 or more than 6,000, a name of more than 12 characters.

**At an event**

9. With `?event` at the end of the address, nothing on screen leads away from the game. "Open the second screen" is gone, and so are the words ", or open it here". The code shows on every size of screen and "See your front page" never does. Dares are ignored.

## How to build it

**The code**

- Run `npm install uqr@0.1.3`. It is small, has an MIT licence and no dependencies of its own. Use only `encode(text, { ecc: 'L', border: 0 })`. It returns `size` and `data`, where `data[row][column]` is `true` for a dark square.
- New file `src/code.ts` with `drawCode(svg: SVGSVGElement, text: string): boolean`. It sets `viewBox` to `0 0 size size` and fills the SVG with one `<path>`: `M column row h1 v1 h-1 z` for every dark square, `fill="#161213"`, `shape-rendering="crispEdges"`. Build it with `createElementNS` and `setAttribute`, not `innerHTML`. If `encode` throws, it empties the SVG and returns `false`, and the caller hides the code.
- In `src/frontPage.ts`:

```ts
/** Where phones find the front page when the game itself isn't on the web, as at a booth with no connection. */
export const PUBLIC_HOME = 'https://walterkibet04.github.io/pin-drop/';

/** `here` is the game's own address. */
export function frontPageAddress(link: string, here: string): string;
```

  When `here` starts with `https://`, the front page is the `page.html` next to it. Otherwise it is `PUBLIC_HOME` plus `page.html`. Then comes `#` and the link.

**The dare**

- New file `src/dare.ts`, all pure functions:

```ts
export interface Dare {
  score: number;
  /** Empty when the friend didn't give one. */
  name: string;
}

/** Reads the part after the #, such as "beat=4820.Walter". */
export function readDare(hash: string): Dare | undefined;
/** For the start screen. */
export function dareNote(dare: Dare): string;
/** For the results. */
export function dareResult(dare: Dare, total: number): string;
```

- The score is a whole number from 1 to 6,000. The name comes after the first dot, through `decodeURIComponent`. It may be empty, may have dots in it, and is at most 12 characters, counted with `Array.from`.
- Numbers on screen get a comma: "by 1,320".

**The pages**

- `index.html`:
  - `<p id="dare" class="hand" hidden></p>` in `#start`, between the paragraph and the buttons.
  - `<p id="dare-result" class="hand" hidden></p>` in the results, just before `<h2 id="head">`.
  - Inside the results `.row`, straight after the "See your front page" link:

```html
<div id="take-home" hidden>
  <div id="code"><svg role="img" aria-label="A code that opens your front page on a phone"></svg></div>
  <p><b>Take your front page home</b>Scan it with your phone<span class="way-out">, or <a id="front-page-here" target="_blank" rel="noopener">open it here</a></span>.</p>
</div>
```

  - Add the class `way-out` to the "Open the second screen" link.
- `src/style.css`:
  - `#dare` and `#dare-result`: `color:var(--red)`, `transform:rotate(-3deg)`, `transform-origin:left center`, `line-height:.9`. `#dare` is `clamp(34px,4.6vw,52px)` with 18 pixels of space above and 6 below. `#dare-result` is `clamp(30px,2.6vw,40px)` with 10 pixels below.
  - `#take-home`: not shown by default. When shown it is `display:flex`, takes the whole width of the row (`flex:0 0 100%`), with `gap:18px`, `align-items:center` and 10 pixels of space above.
  - `#code`: `flex:none`, `width:clamp(132px,17vh,180px)`, `padding:11px`, `border-radius:4px`, `background:var(--paper)`. The SVG inside is `display:block`, as wide as its box, and square.
  - The words: 16 pixels, `line-height:1.35`, `var(--soft)`, no margin. The bold line is `display:block`, `var(--paper)`, 21 pixels, `line-height:1.15`, with 5 pixels below. The link is `var(--paper)`, underlined.
  - In the wide layout (`min-width:960px` and `min-aspect-ratio:13/10`), `#take-home` shows and `#front-page` doesn't.
  - With the class `event` on `<html>`: `.way-out` doesn't show, `#take-home` shows and `#front-page` doesn't.
- `src/results.ts`:
  - `updateFrontPageLink` also sets the address of `#front-page-here` and draws the code, from `frontPageAddress(link, window.location.href)`. `#take-home` is hidden when there is no front page or the code can't be drawn.
  - `export function setDare(dare: Dare | undefined): void`. `showResults` fills `#dare-result` from it, and hides it when there is no dare.
- `src/main.ts`:
  - Event mode: `new URLSearchParams(window.location.search).has('event')` puts the class `event` on `<html>`.
  - Read the dare when the page loads and on `hashchange`, unless it is an event. Show it in `#dare` and pass it to `setDare`.
  - `nextPlayer` forgets the dare, hides `#dare` and cleans the address with `history.replaceState(null, '', window.location.pathname + window.location.search)`.
- Text goes on the page with `textContent`.

Leave the sound, the arena, the people, the scoring, the top ten, the second screen, `page.html`, `src/page.ts` and `src/press.ts` alone.

## Tests

New file `tests/dare.test.ts`:

- `readDare` reads `beat=4820.Walter` and `#beat=4820.Walter`, an empty name (`beat=4820.`), and names with a dot, a space and an accent
- it refuses an empty text, `beat=`, `beat=abc.Walter`, `beat=0.Walter`, `beat=6001.Walter`, a name of 13 characters, broken `%` codes and `page=4820.Walter`
- `dareNote` with a name and without
- `dareResult` for a win, a draw and a loss, with a name and without, and "by 1,320"

In `tests/frontPage.test.ts`, for `frontPageAddress`:

- from `https://example.com/games/pin-drop/` the address is `https://example.com/games/pin-drop/page.html#` and the link
- the same from `https://example.com/games/pin-drop/index.html?event#beat=1.A`
- from `http://localhost:5173/` and from `file:///C:/pin-drop/index.html` it starts with `PUBLIC_HOME`

## Also

- In `README.md`, rewrite the "Front page" section to cover the code and the dare, and add `?event` to "At an event".
- Add `src/code.ts` and `src/dare.ts` to the list in `.junie/AGENTS.md`.

## Finished when

- `npm test`, `npm run typecheck` and `npm run build` all pass.
- On a wide screen the results show a code, and a phone camera reads it as the address of the front page.
- `#beat=4820.Walter` shows the note on the start screen, and after a run the results say who is ahead.
