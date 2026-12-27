# Pin Drop

A one-minute game you play by ear. The arena is dark and someone is after the trophy. Listen for their footsteps, turn to face them and take their picture. The closer you let them get, the better the photo. Leave it too late and the trophy is gone.

**[Play it in your browser](https://walterkibet04.github.io/pin-drop/)**, with headphones if you have them.

| What the player sees | What the crowd sees |
|---|---|
| ![The start screen, with a burglar in a striped jumper caught by the flash behind the title](public/player.jpg) | ![A photo of a cloud with arms, pinned up large, with "Front page!" written above it](docs/crowd.jpg) |

Made for a booth at an esports event: a run takes about a minute, the game explains itself, it needs no internet connection, it gets ready for the next player on its own, and every player leaves with a front page to share.

## Run it

You need Node.js 22.12 or newer.

```
npm install
npm run dev
```

The game opens in your browser. Once it is installed, it needs no internet connection.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game and reloads it as you edit |
| `npm test` | Runs the unit tests |
| `npm run typecheck` | Checks the types |
| `npm run build` | Makes a version to put online, in `dist` |

## Controls

| | Turn | Take the photo |
|---|---|---|
| Mouse | Move left and right | Click |
| Keyboard | Left and right arrows | Space |
| Touch | Drag | Tap |

While the camera has someone in the frame it beeps like a parking sensor: the faster the beeps, the closer they are. Each beep comes from the side of the picture they are on, so you can centre them by ear. Taking the photo at the first beep earns about half the points. Waiting until the beeps race earns nearly all of them.

## Second screen

Choose **Open the second screen** on the start screen to open the top ten photos in a new tab. Drag that tab to a monitor facing the crowd and press F11 to fill the screen. It has to be the same browser on the same computer as the game. When a player who made the top ten adds their name, their photo drops onto the wall by itself, with no internet connection.

While someone plays, every photo fills the second screen the moment it is taken, with the verdict and the points. At the end the crowd sees the total and all six photos.

## Front page

Every run ends with a front page: the player's best photo, a headline and their score. They type their name and press **Print it**, and a code appears that opens the page on their own phone. When someone plays on a phone, the front page opens straight away.

**Dare a friend** sends a link to it, and the chat shows the headline and a photo next to the link. The friend sees the same front page with a button such as **Beat 4,820**, which starts a game against that score, and the results say who is ahead. **Send just the picture** is for places where a link is no use.

Nothing is uploaded. The link holds only a few numbers, such as who was there, how far away they were and where the camera was pointing, and the page takes the same photo again from those. Chat apps never see those numbers, so `npm run build` also makes a page for each headline, with its own picture from `public/news` to show next to the link.

If you put your own copy online, change `PUBLIC_HOME` in `src/frontPage.ts`. Without a connection, the code points there. The `og:image` lines in `index.html` and `page.html` need the new address too, because chat apps show that picture next to a link.

## At an event

Open the second screen first. Then add `?event` to the address of the game. That hides every link that leads away from it, shows the code on any size of screen and ignores scores sent by friends. The game itself needs no connection, because the player's phone opens the front page over its own.

When a player walks away in the middle of a game, it goes back to the start after 20 seconds. On the results screen a countdown appears after 30 seconds, and 10 seconds later the game is ready for the next player, who gets the practice again. If someone typed their name but forgot to press the button, their score is saved for them.

## How the sound works

Every footstep is made in the browser from noise and simple tones, so there are no recordings. In headphones, each one goes through the browser's head model and the far ear is turned down further, because the head model alone was too subtle to play by. Steps behind you are duller and a little quieter, and turning your head makes the direction clear.

Laptop speakers can't place a sound to one side very well, so speaker mode works differently. The camera acts like a directional microphone: point it at the footsteps and they get louder and clearer, turn away and they fade. The edge of the screen also lights up on the side each step came from. That is on by default with speakers, and the "Show sound" button turns it on or off in either mode.

## How it was made

In WebStorm, with help from AI tools. [AI_SHOWCASE.md](AI_SHOWCASE.md) tells how I worked, what each test run changed, and what went wrong.

## Licence

MIT
