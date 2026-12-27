# Working on Pin Drop

Pin Drop is a one-minute browser game for an esports booth. The arena is dark. Players listen for footsteps, turn towards them and take a flash photo. It uses TypeScript, Vite and three.js, with no framework.

## Commands

- `npm run dev` starts the game
- `npm test` runs the unit tests
- `npm run typecheck` checks the types

Run the last two before calling a task finished.

## Where things are

- `src/rules.ts`: rounds, scoring and verdicts, as pure functions
- `src/idle.ts`: what to do after a stretch without input, as a pure function
- `src/game.ts`: what happens when, from the start screen to the results
- `src/stage.ts`: the camera, the flash and the photos
- `src/arena.ts`, `src/people.ts`, `src/shapes.ts`: the 3D models
- `src/sound.ts`: every sound in the game
- `src/hud.ts`: the viewfinder and the red pencil
- `src/results.ts`: what comes after a run: the prints, the player's name and their front page
- `src/frontPage.ts`: the link to a front page and the words on it, as pure functions
- `src/press.ts`: draws the front page as a picture
- `src/code.ts`: the code that phones scan
- `src/dare.ts`: a friend's score to beat, as pure functions
- `src/names.ts`: how a player's name is written into a link and read back
- `page.html`, `src/page.ts` and `src/page.css`: the page that shows a front page. The player can share it, and a friend can play against it
- `public/player.jpg`: the picture that chat apps show next to a link to the game
- `public/news`: a picture for each headline, to show next to a friend's link. `vite.config.js` makes a page for each one
- `src/topTen.ts`: the names and scores saved on this computer, shared with the second screen
- `src/live.ts`: photos and totals sent to the second screen while someone plays
- `wall.html`, `src/wall.ts` and `src/wall.css`: the top ten shown to the crowd
- `src/shared.css`: colours, pins and handwriting shared by both screens
- `src/playtest.ts`: notes on how each run went, for tuning the game while developing
- `src/main.ts`: mouse, touch and keyboard

## Rules

- The game must work with no internet connection. No CDN links, web fonts or network requests.
- Don't add a dependency unless the task asks for one.
- All sound is made in `src/sound.ts`. No audio files.
- Never let the flash fire more often than `FLASH_RECHARGE`. It protects people with photosensitive epilepsy.
- Everything has to work with only a mouse, and with only a keyboard.
- `localStorage` can be missing or full. Catch the error and carry on.
- Put anything a player types on the page with `textContent`, never `innerHTML`.
- Use the colours already in `src/style.css`. Red is only for the exit signs, the viewfinder, the pencil, the pins and a distance that is getting dangerous.
- Words on screen are short and plain, in British spelling, with no emoji.
- Use full words for names. Comments explain why, not what.
- Logic that can be tested goes in a pure function with a test in `tests/`.
- Change only the files the task needs.
