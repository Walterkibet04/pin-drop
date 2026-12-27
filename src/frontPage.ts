import { DEG, inMetres, wrapAngle } from './maths';
import { readName, writeName } from './names';
import type { IntruderId } from './people';

/** Where phones find the front page when the game itself isn't on the web, as at a booth with no connection. */
export const PUBLIC_HOME = 'https://walterkibet04.github.io/pin-drop/';

/** The folder this copy of the game is in, or the public one if other people's phones can't reach this copy. */
const homeOf = (here: string): string => (here.startsWith('https://') ? new URL('./', here).href : PUBLIC_HOME);

/** The address behind the code on the results. `here` is the game's own address. */
export const frontPageAddress = (link: string, here: string): string => `${homeOf(here)}page.html#${link}`;

/** The address for a friend. The same front page, with playing first instead of sharing, and with its headline next to the link in a chat. */
export const dareAddress = (page: FrontPage, here: string): string => `${homeOf(here)}${storyOf(page)}.html?dare#${writeLink(page)}`;

/** The address in the corner of the front page, for anyone who only gets to see the picture. */
export const printedAddress = (here: string): string => homeOf(here).replace(/^https:\/\/|\/$/g, '');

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

// The order cannot change, or old links would show the wrong person.
const INTRUDER_ORDER: readonly IntruderId[] = ['stripes', 'box', 'ghost', 'plant', 'coat', 'cloud'];
type Story = IntruderId | 'gone';
const HEADLINES: Record<Story, [string, string]> = {
  stripes: ['Burglar came', 'dressed as one'],
  box: ['Box found', 'with feet'],
  ghost: ['Ghost caught', 'on film'],
  plant: ['Office plant', 'tries to leave'],
  coat: ['Tall man is', 'two people'],
  cloud: ['Cloud arrested', 'indoors'],
  gone: ['Trophy gone', 'by morning'],
};
/** Each one has a picture in public/news, and the build makes a page for it. */
export const STORIES = Object.keys(HEADLINES);
const storyOf = ({ caught, shot }: FrontPage): Story => (caught === 0 ? 'gone' : shot.who);
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** The part after the #. */
export function writeLink(page: FrontPage): string {
  const { shot } = page;
  const fields = [
    String(INTRUDER_ORDER.indexOf(shot.who)),
    tenthsOfADegree(shot.bearing),
    String(Math.round(shot.distance * 100)),
    String(Math.round(shot.turn * 100)),
    String(Math.round(shot.sway * 100)),
    tenthsOfADegree(shot.heading),
    // No cat is a cat at distance 0. Empty parts would put dots side by side, and some apps end a link there.
    shot.cat ? tenthsOfADegree(shot.cat.bearing) : '0',
    shot.cat ? String(Math.round(shot.cat.distance * 100)) : '0',
    String(page.caught),
    String(page.total),
    page.date.replaceAll('-', ''),
    ...(page.name ? [writeName(page.name)] : []),
  ];
  return fields.join('.');
}

/** Reads a link from outside the game, so every field is checked before use. */
export function readLink(text: string): FrontPage | undefined {
  const fields = (text.startsWith('#') ? text.slice(1) : text).split('.');
  if (fields.length < 11) return undefined;

  const [whoText, bearingText, distanceText, turnText, swayText, headingText,
    catBearingText, catDistanceText, caughtText, totalText, dateText] = fields;
  const whoIndex = integer(whoText);
  if (whoIndex === undefined || whoIndex < 0 || whoIndex >= INTRUDER_ORDER.length) return undefined;
  const bearing = integer(bearingText);
  const distance = integer(distanceText);
  const turn = integer(turnText);
  const sway = integer(swayText);
  const heading = integer(headingText);
  const caught = integer(caughtText);
  const total = integer(totalText);
  if (bearing === undefined || !within(bearing / 10, -180, 180)) return undefined;
  if (distance === undefined || !within(distance, 30, 2000)) return undefined;
  if (turn === undefined || !within(turn / 100, -Math.PI, Math.PI)) return undefined;
  if (sway === undefined || !within(sway, -100, 100)) return undefined;
  if (heading === undefined || !within(heading / 10, -180, 180)) return undefined;
  if (caught === undefined || !within(caught, 0, 6)) return undefined;
  if (total === undefined || !within(total, 0, 6000)) return undefined;
  if (!validDate(dateText)) return undefined;

  const name = readName(fields.slice(11).join('.'));
  if (name === undefined) return undefined;

  let cat: Shot['cat'];
  if (Number(catDistanceText) !== 0) {
    const catBearing = integer(catBearingText);
    const catDistance = integer(catDistanceText);
    if (catBearing === undefined || !within(catBearing / 10, -180, 180)) return undefined;
    if (catDistance === undefined || !within(catDistance, 30, 2000)) return undefined;
    cat = { bearing: (catBearing / 10) * DEG, distance: catDistance / 100 };
  }

  return {
    shot: {
      who: INTRUDER_ORDER[whoIndex],
      bearing: (bearing / 10) * DEG,
      distance: distance / 100,
      turn: turn / 100,
      sway: sway / 100,
      heading: (heading / 10) * DEG,
      ...(cat ? { cat } : {}),
    },
    caught,
    total,
    name,
    date: `${dateText.slice(0, 4)}-${dateText.slice(4, 6)}-${dateText.slice(6, 8)}`,
  };
}

export function wordsFor(page: FrontPage): { headline: [string, string]; date: string; caption: string; story: string } {
  const { caught, name, shot } = page;
  const guard = name ? `Night guard ${name}` : 'The night guard';
  const credit = `Photo by ${name || 'the night guard'}.`;
  const nobodyCaught = caught === 0;

  let story: string;
  if (nobodyCaught) {
    story = `Six people walked in last night. ${guard} says it was a quiet night. The trophy has not been seen since.`;
  } else if (caught === 6) {
    story = `The trophy is safe this morning. ${guard} heard six people coming in the dark and photographed every one of them.`;
  } else {
    story = `${guard} heard them coming in the dark and photographed ${NUMBERS[caught]} of the six. The other ${NUMBERS[6 - caught]} got as far as the trophy.`;
  }

  return {
    headline: HEADLINES[storyOf(page)],
    date: wordsDate(page.date),
    caption: nobodyCaught
      ? `The last anyone saw of the trophy. ${credit}`
      : `Stopped ${inMetres(shot.distance)} metres from the trophy. ${credit}`,
    story,
  };
}

/** The short way round, so the reader never sees more than half a turn. */
function tenthsOfADegree(angle: number): string {
  return String(Math.round((wrapAngle(angle) / DEG) * 10));
}

function integer(text: string): number | undefined {
  if (!/^-?\d+$/.test(text)) return undefined;
  const value = Number(text);
  return Number.isSafeInteger(value) ? value : undefined;
}

function within(value: number, min: number, max: number): boolean {
  return value >= min && value <= max;
}

function validDate(text: string): boolean {
  if (!/^\d{8}$/.test(text)) return false;
  const year = Number(text.slice(0, 4));
  const month = Number(text.slice(4, 6));
  const day = Number(text.slice(6, 8));
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function wordsDate(text: string): string {
  const date = new Date(`${text}T00:00:00Z`);
  return `${WEEKDAYS[date.getUTCDay()]} ${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
