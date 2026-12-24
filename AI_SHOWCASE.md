# How Pin Drop was made

I made Pin Drop for the Cloud9 x JetBrains "Sky's the Limit" hackathon, in WebStorm, with two AI tools: Junie, which is JetBrains' coding agent, and Claude. This page says who did what, including what went wrong.

## Who did what

| | |
|---|---|
| **Me** | Picked the idea, set up the project in WebStorm, gave Junie each job, played every version and decided what to do next |
| **Claude** | Suggested the idea, wrote the first version and most of the game code, wrote Junie's job files, reviewed what Junie built and fixed what was wrong |
| **Junie** (Lite, in WebStorm) | Built the four things that turn it into a booth game: the top ten, the second screen, the reset for the next player and the live photos, each with its own tests |

## How the work with Junie went

Every job is a file in [`.junie/tasks`](.junie/tasks). They all have the same parts: what people see, how to build it, which files to leave alone, which tests to add, and when it counts as finished. The rules for the whole project are in [`.junie/AGENTS.md`](.junie/AGENTS.md). For example, the game has to work with no internet connection, and the flash can never fire too often, because that could hurt someone with photosensitive epilepsy.

Each job got a new Junie session, so it read the code as it was that day. After each one, Claude read Junie's changes line by line, tried them in a real browser and fixed what was wrong before the next job started.

| Job | What Junie built | What the review found |
|---|---|---|
| [1. Top ten](.junie/tasks/01-top-ten.md) | Names, scores and a photo from each run, saved in the browser | The results page broke once the list was full, and the keyboard lost its place after saving a name |
| [2. Second screen](.junie/tasks/02-second-screen.md) | A page for a monitor facing the crowd that updates by itself | The handwriting had gone missing and the photos were too small for a crowd, so the layout was redone |
| [3. Next player](.junie/tasks/03-next-player.md) | The game goes back to the start when someone walks away | "Pin it up" stopped working with an empty name. Another mistake was in the job file itself: it told Junie to turn off "Softer flash" when the same player only pressed Quit |
| [4. Live photos](.junie/tasks/04-live-photos.md) | Every photo fills the second screen the moment it is taken | The names were too small to read from a distance, and the total could cover a new photo landing on the wall |

Junie was good at the logic. It followed the job files closely, left alone what it was told to leave alone, and said so when it hadn't tried something in a browser. What needed the most work was how things looked, because it wrote the pages without seeing them.

## What playing it changed

| My run | Score | What it showed | What changed |
|---|---|---|---|
| 1 | 1,230 | I was guessing where people were, and I didn't know when to click | Practice now starts with the lights on, the edge of the screen lights up on the side the steps come from, and the mouse arrow is hidden while you play |
| 2 | 2,530 | I found people, but I clicked too early. My best photo was taken from about 7 metres away | The camera beeps like a parking sensor, slow when they are far away and fast when it is time. Practice no longer lets you click early |
| 3 | 4,120 | I caught all six and waited well, but I lost points for framing without knowing why | The photo says "Off centre", and each beep comes from the side the person is on |

While the game is being developed, it keeps notes on each run in the browser: how far away people were, how long they took to find and how well they were framed. That is how a run turned into a list of things to fix.

## Tools

- **WebStorm 2026.3** for the project, the npm scripts and the game server
- **Junie Lite** for the four jobs above
- **Claude** for the design, most of the code, and the reviews
- **Vite, TypeScript, three.js and Vitest** in the game itself
