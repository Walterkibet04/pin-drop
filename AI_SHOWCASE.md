# How Pin Drop was made

Pin Drop is my solo entry for the Cloud9 x JetBrains "Sky's the Limit" hackathon. I made it in WebStorm.

I worked in a loop. I decided what the game needed next, gave that job to an AI tool, played the result, and decided again. Junie, the coding agent in WebStorm, built the six features that turn Pin Drop into a booth game. Another AI assistant helped with the design, the code and the reviews.

## What playing it changed

The game got better every time I played it. My first three runs show how.

| My run | Score | What it showed | What changed |
|---|---|---|---|
| 1 | 1,230 | I was guessing where people were, and I didn't know when to click | Practice now starts with the lights on, the edge of the screen lights up on the side the steps come from, and the mouse arrow is hidden while you play |
| 2 | 2,530 | I found people, but I clicked too early. My best photo was taken from about 7 metres away | The camera beeps like a parking sensor, slow when they are far away and fast when it is time. Practice no longer lets you click early |
| 3 | 4,120 | I caught all six and waited well, but I lost points for framing without knowing why | The photo says "Off centre", and each beep comes from the side the person is on |

While the game is being developed, it keeps notes on each run in the browser: how far away people were, how long they took to find and how well they were framed. That is how a run turned into a list of things to fix.

After that I tried the game on my phone, and other people played it and liked it. The next thing I chose was the front page: something every player can take home and send to a friend. When I sent mine on WhatsApp, only the link arrived, without the picture. Now the link brings a picture with it: the chat shows the headline and a photo next to the link.

## How I worked with Junie

Every job is a file in [`.junie/tasks`](.junie/tasks). They all have the same parts: what people see, how to build it, which files to leave alone, which tests to add, and when it counts as finished. The rules for the whole project are in [`.junie/AGENTS.md`](.junie/AGENTS.md). For example, the game has to work with no internet connection, and the flash can never fire too often, because that could hurt someone with photosensitive epilepsy.

I started a new Junie session for each job, so it read the code as it was that day. After each one, the changes were read line by line and tried in a real browser, and anything wrong was fixed before the next job started.

| Job | What Junie built | What the review found |
|---|---|---|
| [1. Top ten](.junie/tasks/01-top-ten.md) | Names, scores and a photo from each run, saved in the browser | The results page broke once the list was full, and the keyboard lost its place after saving a name |
| [2. Second screen](.junie/tasks/02-second-screen.md) | A page for a monitor facing the crowd that updates by itself | The handwriting had gone missing and the photos were too small for a crowd, so the layout was redone |
| [3. Next player](.junie/tasks/03-next-player.md) | The game goes back to the start when someone walks away | The button for saving a name stopped working when the box was empty. Another mistake was in the job file itself: it told Junie to turn off "Softer flash" when the same player only pressed Quit |
| [4. Live photos](.junie/tasks/04-live-photos.md) | Every photo fills the second screen the moment it is taken | The names were too small to read from a distance, and the total could cover a new photo landing on the wall |
| [5. Front page](.junie/tasks/05-front-page.md) | A newspaper page with the player's best photo. The link carries only a few numbers, and the page takes the same photo again | The buttons fell off the screen on a phone held sideways, and the distance could differ from the one on the results page. The job file itself had called every player "he" |
| [6. Take it home](.junie/tasks/06-take-it-home.md) | A code that opens the front page on the player's phone, and a link that dares a friend to beat the score | The bottom of the code fell off smaller screens. The job file had a bigger mistake: only players in the top ten could put their name on their front page |

Junie was good at the logic. It followed the job files closely, left alone what it was told to leave alone, and said so when it hadn't tried something in a browser. What needed the most work was how things looked on real screens, because it wrote the pages without seeing them.

## Tools

- **WebStorm 2026.3** for the project, the npm scripts and the game server
- **Junie Lite** for the six jobs above
- **Another AI assistant** for help with design, code and reviews
- **Vite, TypeScript, three.js and Vitest** in the game itself
