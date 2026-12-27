import '@fontsource/reenie-beanie/400.css';
import '@fontsource/schibsted-grotesk/400.css';
import '@fontsource/schibsted-grotesk/500.css';
import '@fontsource/schibsted-grotesk/700.css';
import '@fontsource/schibsted-grotesk/900.css';
import './shared.css';
import './wall.css';

import { find } from './dom';
import { onLiveMessage, type LiveMessage, type LivePhoto, type LiveTotal } from './live';
import { withCommas } from './maths';
import { PIN_COLOURS, TILTS, pinSvg } from './pins';
import { MAX_ENTRIES, TOP_TEN_KEY, addedEntry, isSameEntry, readEntries, type Entry } from './topTen';

/** How long a new name stays red. */
const HIGHLIGHT_FOR = 10_000;
const PHOTO_STAYS = 2600;
const TOTAL_STAYS = 7000;
const DROP_TAKES = 500;

interface PrintDetails {
  photo: string;
  name: string;
  points: number;
  /** Picks the colour of the pin and the tilt. */
  index: number;
  place?: number;
  isNew?: boolean;
  isHighlighted?: boolean;
}

function makePrint({ isNew = false, isHighlighted = false, ...details }: PrintDetails): HTMLElement {
  const { photo, index } = details;
  const print = document.createElement('figure');
  print.style.setProperty('--r', `${TILTS[index % TILTS.length]}deg`);
  print.classList.toggle('hang', isNew);
  print.innerHTML = `${pinSvg(PIN_COLOURS[index % PIN_COLOURS.length])}<img alt="">
    <figcaption class="hand"><span class="place"></span><span class="name"></span><strong></strong></figcaption>`;
  if (photo.startsWith('data:image/jpeg')) print.querySelector('img')!.src = photo;

  const [place, name, points] = print.querySelectorAll('figcaption > *');
  if (details.place === undefined) place.remove();
  else place.textContent = String(details.place);
  name.textContent = details.name;
  name.classList.toggle('new', isHighlighted);
  points.textContent = withCommas(details.points);
  return print;
}

function makeText(className: string, text: string): HTMLElement {
  const line = document.createElement('p');
  line.className = className;
  line.textContent = text;
  return line;
}

// The top ten

const highlighted: Entry[] = [];
let entries = readEntries();

/** Every place has a spot on the wall. Until someone earns it, the spot is an empty outline. */
function renderWall(newEntry?: Entry): void {
  const places = Array.from({ length: MAX_ENTRIES }, (_, index) => {
    const entry = entries[index];
    if (!entry) return makeGap(index);
    return makePrint({
      photo: entry.photo,
      name: entry.name,
      points: entry.score,
      index,
      place: index + 1,
      isNew: entry === newEntry,
      isHighlighted: highlighted.some((other) => isSameEntry(entry, other)),
    });
  });
  find('#photos').replaceChildren(...places);
}

function makeGap(index: number): HTMLElement {
  const gap = document.createElement('figure');
  gap.className = 'gap hand';
  gap.style.setProperty('--r', `${TILTS[index % TILTS.length]}deg`);
  gap.textContent = index === 0 ? 'Nobody yet. The first photo goes here.' : String(index + 1);
  return gap;
}

renderWall();

// The game runs in another window of the same browser. This fires whenever it saves the list.
window.addEventListener('storage', (event) => {
  if (event.key !== TOP_TEN_KEY && event.key !== null) return;

  const updated = readEntries();
  const added = addedEntry(entries, updated);
  entries = updated;
  if (added) {
    highlighted.push(added);
    window.setTimeout(() => {
      highlighted.shift();
      renderWall();
    }, HIGHLIGHT_FOR);
    // Don't cover the moment their photo lands on the wall.
    takeDown();
  }
  renderWall(added);
});

// While someone is playing

const live = find('#live');
let liveTimer = 0;
let run: LivePhoto[] = [];

function showLive(message: LiveMessage): void {
  if (message.kind === 'photo') {
    run.push(message);
    putUp(photoScene(message), PHOTO_STAYS);
  } else if (message.kind === 'total') {
    putUp(totalScene(message), TOTAL_STAYS);
  } else {
    run = [];
    takeDown();
  }
}

function photoScene({ photo, name, points, verdict, soft }: LivePhoto): HTMLElement[] {
  const print = makePrint({ photo, name, points, index: run.length - 1, isNew: true });
  const scene = [makeText('verdict hand', verdict), print];
  if (soft) return scene;
  const flash = document.createElement('div');
  flash.className = 'flash';
  return [...scene, flash];
}

/** The total, with the photos from the run in a row under it. */
function totalScene({ total, headline }: LiveTotal): HTMLElement[] {
  const strip = document.createElement('div');
  strip.className = 'strip';
  strip.append(...run.map(({ photo, name, points }, index) => makePrint({ photo, name, points, index, isNew: true })));
  return [makeText('total', withCommas(total)), makeText('headline', headline), strip];
}

function putUp(scene: HTMLElement[], stays: number): void {
  takeDown();
  live.replaceChildren(...scene);
  live.hidden = false;
  liveTimer = window.setTimeout(() => {
    live.classList.add('leaving');
    liveTimer = window.setTimeout(takeDown, DROP_TAKES);
  }, stays);
}

function takeDown(): void {
  window.clearTimeout(liveTimer);
  live.classList.remove('leaving');
  live.hidden = true;
}

onLiveMessage(showLive);
