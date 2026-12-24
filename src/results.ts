import { readBest, saveBest } from './bestScore';
import { find } from './dom';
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
}

const formatScore = (score: number): string => score.toLocaleString('en');
let pendingEntry: Entry | undefined;

export function showResults(prints: Print[]): void {
  const caught = prints.filter((print) => print.caught);
  const total = prints.reduce((sum, print) => sum + print.points, 0);
  const previousBest = readBest();
  if (total > previousBest) saveBest(total);

  find('#head').textContent = caughtHeadline(caught.length);
  find('#total').textContent = formatScore(total);
  find('#line').textContent = summary(total, caught);
  find('#record').textContent = record(total, previousBest);
  find('#prints').replaceChildren(...prints.map(pinUp));
  const entries = readEntries();
  pendingEntry = makesTheList(entries, total)
    ? { name: '', score: total, at: new Date().toISOString(), photo: bestPhoto(prints) }
    : undefined;
  const form = find<HTMLFormElement>('#top-ten-form');
  const name = find<HTMLInputElement>('#top-ten-name');
  form.hidden = pendingEntry === undefined;
  form.onsubmit = submitTopTen;
  name.value = '';
  renderTopTen(entries);
  find('#sheet').hidden = false;
  if (pendingEntry) name.focus({ preventScroll: true });
  else find('#again').focus({ preventScroll: true });
}

const typedName = (): string => find<HTMLInputElement>('#top-ten-name').value.trim().slice(0, 12);

function submitTopTen(event: SubmitEvent): void {
  event.preventDefault();
  addToTopTen(typedName() || 'Nobody');
  // The field that had the focus has just gone, so hand it to the next thing they'll want.
  find('#again').focus({ preventScroll: true });
}

/** For someone who typed their name but moved on without pressing the button. An empty box isn't saved. */
export function pinUpTypedName(): void {
  const name = typedName();
  if (name) addToTopTen(name);
}

function addToTopTen(name: string): void {
  if (!pendingEntry) return;
  const playerEntry = { ...pendingEntry, name };
  const entries = addEntry(readEntries(), playerEntry);
  saveEntries(entries);
  renderTopTen(entries, playerEntry);
  pendingEntry = undefined;
  find<HTMLFormElement>('#top-ten-form').hidden = true;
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
    score.textContent = formatScore(entry.score);
    row.append(place, name, score);
    return row;
  }));
}

function bestPhoto(prints: Print[]): string {
  if (prints.length === 0) return '';
  const best = prints.reduce((a, b) => (b.points > a.points ? b : a));
  const photo = document.createElement('canvas');
  photo.width = 600;
  photo.height = 400;
  const context = photo.getContext('2d');
  if (!context) return '';
  context.drawImage(best.photo, 0, 0, photo.width, photo.height);
  return photo.toDataURL('image/jpeg', 0.8);
}

function summary(total: number, caught: Print[]): string {
  if (caught.length === 0) return runVerdict(total);
  const best = caught.reduce((a, b) => (b.points > a.points ? b : a));
  const name = INTRUDERS[best.who].name;
  const averageDistance = caught.reduce((sum, print) => sum + print.distance, 0) / caught.length;
  return `${runVerdict(total, averageDistance)} Best shot: “${name}”, ${best.distance.toFixed(1)} metres from the trophy.`;
}

function record(total: number, previousBest: number): string {
  if (total > 0 && previousBest === 0) return 'First score on this computer.';
  if (total > 0 && total >= previousBest) return 'New best on this computer.';
  return previousBest > 0 ? `Best on this computer: ${formatScore(previousBest)}` : '';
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
