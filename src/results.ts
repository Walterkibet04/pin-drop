import { readBest, saveBest } from './bestScore';
import { drawCode } from './code';
import { dareResult, type Dare } from './dare';
import { find } from './dom';
import { frontPageAddress, writeLink, type FrontPage, type Shot } from './frontPage';
import { inMetres, withCommas } from './maths';
import { INTRUDERS, type IntruderId } from './people';
import { PIN_COLOURS, TILTS, pinSvg } from './pins';
import { caughtHeadline, runVerdict } from './rules';
import { addEntry, makesTheList, readEntries, saveEntries, type Entry } from './topTen';

/** One round's photo. If they got past you, it's the one of them taking the trophy. */
export interface Print {
  caught: boolean;
  photo: HTMLCanvasElement;
  who: IntruderId;
  points: number;
  distance: number;
  shot: Shot;
}

/** A finished run that has no name on it yet. */
interface Unsigned {
  frontPage: FrontPage;
  /** Only when the score makes the top ten. */
  entry?: Entry;
}

let unsigned: Unsigned | undefined;
let dare: Dare | undefined;

/** The score a friend dared this player to beat, if there is one. */
export function setDare(next: Dare | undefined): void {
  dare = next;
}

export function showResults(prints: Print[]): void {
  const caught = prints.filter((print) => print.caught);
  const total = prints.reduce((sum, print) => sum + print.points, 0);
  const best = bestPrint(prints);
  const previousBest = readBest();
  if (total > previousBest) saveBest(total);

  const dareLine = find('#dare-result');
  dareLine.textContent = dare ? dareResult(dare, total) : '';
  dareLine.hidden = !dare;
  find('#head').textContent = caughtHeadline(caught.length);
  find('#total').textContent = withCommas(total);
  find('#line').textContent = summary(total, caught);
  find('#record').textContent = record(total, previousBest);
  find('#prints').replaceChildren(...prints.map(pinUp));

  const entries = readEntries();
  renderTopTen(entries);
  unsigned = {
    frontPage: { shot: best.shot, caught: caught.length, total, name: '', date: today() },
    entry: makesTheList(entries, total)
      ? { name: '', score: total, at: new Date().toISOString(), photo: best.photo.toDataURL('image/jpeg', 0.8) }
      : undefined,
  };
  askForName();
}

/** The name comes first, because it is printed on the front page. */
function askForName(): void {
  const form = find<HTMLFormElement>('#name-form');
  const name = find<HTMLInputElement>('#player-name');
  form.onsubmit = submitName;
  form.hidden = false;
  name.value = '';
  find('#take-home').hidden = true;
  find('#front-page').hidden = true;
  find('#sheet').hidden = false;
  name.focus({ preventScroll: true });
}

const typedName = (): string => find<HTMLInputElement>('#player-name').value.trim().slice(0, 12);

function submitName(event: SubmitEvent): void {
  event.preventDefault();
  sign(typedName());
  const takeHome = find('#take-home');
  const isOnScreen = takeHome.offsetParent !== null;
  // Not to a button, or holding Enter a moment too long would start the next game.
  if (isOnScreen) takeHome.focus({ preventScroll: true });
  // A phone has nothing to scan the code with, so its front page opens straight away.
  else find('#front-page').click();
}

/** For someone who typed their name but moved on without pressing the button. An empty box isn't saved. */
export function signTypedName(): void {
  const name = typedName();
  if (name) sign(name);
}

/** Every run gets a front page. A score that makes the top ten goes on the wall as well. */
function sign(name: string): void {
  if (!unsigned) return;
  const { frontPage, entry } = unsigned;
  unsigned = undefined;
  find('#name-form').hidden = true;
  handOver({ ...frontPage, name });
  if (!entry) return;
  // Without a name it's "Nobody" on the wall and "the night guard" on the front page.
  const signedEntry = { ...entry, name: name || 'Nobody' };
  const entries = addEntry(readEntries(), signedEntry);
  saveEntries(entries);
  renderTopTen(entries, signedEntry);
}

/** The code for a phone to scan, and two links that open the page on this screen. */
function handOver(frontPage: FrontPage): void {
  const link = writeLink(frontPage);
  for (const id of ['#front-page', '#front-page-here']) find<HTMLAnchorElement>(id).href = `page.html#${link}`;
  drawCode(find<SVGSVGElement>('#code'), frontPageAddress(link, window.location.href));
  find('#take-home').hidden = false;
  find('#front-page').hidden = false;
}

function renderTopTen(entries: Entry[], playerEntry?: Entry): void {
  find('#top-ten ol').replaceChildren(...entries.map((entry, index) => {
    const row = document.createElement('li');
    const place = document.createElement('span');
    const name = document.createElement('span');
    const score = document.createElement('span');
    row.classList.toggle('new', entry === playerEntry);
    place.className = 'place';
    place.textContent = String(index + 1);
    name.className = 'name';
    name.textContent = entry.name;
    score.className = 'score';
    score.textContent = withCommas(entry.score);
    row.append(place, name, score);
    return row;
  }));
}

/** The photo worth the most points. If nobody was caught, the last one of them taking the trophy. */
function bestPrint(prints: Print[]): Print {
  const caught = prints.filter((print) => print.caught);
  if (caught.length === 0) return prints[prints.length - 1];
  return caught.reduce((a, b) => (b.points > a.points ? b : a));
}

/** As 2026-12-26, in the player's own time zone. */
function today(): string {
  const now = new Date();
  const twoDigits = (value: number): string => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;
}

function summary(total: number, caught: Print[]): string {
  if (caught.length === 0) return runVerdict(total);
  const best = bestPrint(caught);
  const name = INTRUDERS[best.who].name;
  const averageDistance = caught.reduce((sum, print) => sum + print.distance, 0) / caught.length;
  return `${runVerdict(total, averageDistance)} Best shot: “${name}”, ${inMetres(best.distance)} metres from the trophy.`;
}

function record(total: number, previousBest: number): string {
  if (total > 0 && previousBest === 0) return 'First score on this computer.';
  if (total > 0 && total >= previousBest) return 'New best on this computer.';
  return previousBest > 0 ? `Best on this computer: ${withCommas(previousBest)}` : '';
}

function pinUp(print: Print, index: number): HTMLElement {
  const figure = document.createElement('figure');
  figure.style.setProperty('--i', String(index));
  figure.style.setProperty('--r', `${TILTS[index]}deg`);
  figure.innerHTML = `${pinSvg(PIN_COLOURS[index])}<figcaption class="hand"><span></span><strong></strong></figcaption>`;
  figure.prepend(print.photo);
  const [name, points] = figure.querySelectorAll('figcaption > *');
  name.textContent = print.caught ? INTRUDERS[print.who].name : 'Got past you';
  points.textContent = String(print.points);
  return figure;
}
