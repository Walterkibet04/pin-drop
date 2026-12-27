import { describe, expect, it } from 'vitest';
import { DEG, inMetres } from '../src/maths';
import {
  PUBLIC_HOME, STORIES, dareAddress, frontPageAddress, printedAddress, readLink, wordsFor, writeLink, type FrontPage,
} from '../src/frontPage';

const page: FrontPage = {
  shot: {
    who: 'cloud',
    bearing: -17 * DEG,
    distance: 2.75,
    turn: 0.5,
    sway: -0.25,
    heading: -18.5 * DEG,
    cat: { bearing: 42.3 * DEG, distance: 4.4 },
  },
  caught: 4,
  total: 4820,
  name: 'Walter',
  date: '2026-12-26',
};

describe('front page links', () => {
  it.each([
    ['https://example.com/games/pin-drop/', 'https://example.com/games/pin-drop/page.html#shot'],
    ['https://example.com/games/pin-drop/index.html?event#beat=1.A', 'https://example.com/games/pin-drop/page.html#shot'],
  ])('builds a front page address beside the game at %s', (here, address) => {
    expect(frontPageAddress('shot', here)).toBe(address);
  });

  it.each(['http://localhost:5173/', 'file:///C:/pin-drop/index.html'])('uses the public address from %s', (here) => {
    expect(frontPageAddress('shot', here)).toBe(`${PUBLIC_HOME}page.html#shot`);
  });

  it('gives a friend the page with the same headline', () => {
    const link = writeLink(page);
    expect(dareAddress(page, 'https://example.com/pin-drop/page.html#other')).toBe(`https://example.com/pin-drop/cloud.html?dare#${link}`);
    expect(dareAddress(page, 'http://localhost:5173/page.html#other')).toBe(`${PUBLIC_HOME}cloud.html?dare#${link}`);
    expect(dareAddress({ ...page, caught: 0 }, 'https://example.com/')).toContain('/gone.html?dare#');
  });

  it('has a picture for every headline', () => {
    const pictures = Object.keys(import.meta.glob('../public/news/*'));
    expect(pictures.sort()).toEqual(STORIES.map((story) => `../public/news/${story}.jpg`).sort());
  });

  it.each([
    ['https://example.com/games/pin-drop/page.html#5.1.2', 'example.com/games/pin-drop'],
    ['https://example.com/page.html', 'example.com'],
    ['http://localhost:5173/page.html#5.1.2', 'walterkibet04.github.io/pin-drop'],
  ])('prints a short address for %s', (here, address) => {
    expect(printedAddress(here)).toBe(address);
  });

  it('round-trips a shot with a cat, to the link precision', () => {
    const restored = readLink(writeLink(page))!;
    expect(restored.shot.who).toBe(page.shot.who);
    expect(restored.shot.bearing).toBeCloseTo(page.shot.bearing, 4);
    expect(restored.shot.distance).toBe(page.shot.distance);
    expect(restored.shot.turn).toBe(page.shot.turn);
    expect(restored.shot.sway).toBe(page.shot.sway);
    expect(restored.shot.heading).toBeCloseTo(page.shot.heading, 4);
    expect(restored.shot.cat?.bearing).toBeCloseTo(page.shot.cat!.bearing, 4);
    expect(restored.shot.cat?.distance).toBe(page.shot.cat?.distance);
    expect(restored).toMatchObject({ caught: page.caught, total: page.total, name: page.name, date: page.date });
  });

  it('round-trips a shot without a cat', () => {
    const withoutCat = { ...page, shot: { ...page.shot, cat: undefined } };
    expect(readLink(writeLink(withoutCat))?.shot).toEqual({
      who: 'cloud',
      bearing: -17 * DEG,
      distance: 2.75,
      turn: 0.5,
      sway: -0.25,
      heading: -18.5 * DEG,
    });
  });

  it.each(['', 'Wal.ter', 'Walter Smith', "Zoë O'Neil", 'Bob.', 'Ann (12)', '😀'])('keeps the name "%s"', (name) => {
    expect(readLink(writeLink({ ...page, name }))?.name).toBe(name);
  });

  it.each(['', 'Bob.', 'Ann!', 'Ann (12)', "O'"])('has nothing in the link that a chat app cuts off, for "%s"', (name) => {
    for (const cat of [undefined, page.shot.cat]) {
      const link = writeLink({ ...page, name, shot: { ...page.shot, cat } });
      expect(link).not.toContain('..');
      expect(link).toMatch(/^[\w%.~-]*\w$/);
    }
  });

  it('still reads the first links, which left out the cat and ended in a full stop', () => {
    expect(readLink('5.-170.275.0.50.-185...6.4820.20261226.Walter')).toMatchObject({ name: 'Walter', total: 4820 });
    expect(readLink('5.-170.275.0.50.-185...6.4820.20261226.')).toMatchObject({ name: '', caught: 6 });
  });

  it('keeps a twelve-character name in a short link', () => {
    expect(writeLink({ ...page, name: 'abcdefghijkl' }).length).toBeLessThan(100);
  });

  it.each([
    '',
    'plain words',
    '0.0.250.0.0.0.0.0.4.4820',
    '0.0.250.0.0.0.900.10.4.4820.20261226.Walter',
    '6.0.250.0.0.0...4.4820.20261226.Walter',
    '0.0.0.0.0.0...4.4820.20261226.Walter',
    '0.0.250.0.0.0...4.99999.20261226.Walter',
    '0.0.250.0.0.0...4.4820.20260231.Walter',
    `0.0.250.0.0.0...4.4820.20261226.${'x'.repeat(40)}`,
    '0.0.250.0.0.0...4.4820.20261226.%',
  ])('refuses invalid link %s', (text) => {
    expect(readLink(text)).toBeUndefined();
  });
});

describe('front page words', () => {
  it.each([
    ['stripes', ['Burglar came', 'dressed as one']],
    ['box', ['Box found', 'with feet']],
    ['ghost', ['Ghost caught', 'on film']],
    ['plant', ['Office plant', 'tries to leave']],
    ['coat', ['Tall man is', 'two people']],
    ['cloud', ['Cloud arrested', 'indoors']],
  ] as const)('has the headline for %s', (who, headline) => {
    expect(wordsFor({ ...page, shot: { ...page.shot, who } }).headline).toEqual(headline);
  });

  it('uses the missing-trophy headline when nobody was caught', () => {
    expect(wordsFor({ ...page, caught: 0 }).headline).toEqual(['Trophy gone', 'by morning']);
  });

  it.each([
    [6, 'The trophy is safe this morning. Night guard Walter heard six people coming in the dark and photographed every one of them.'],
    [5, 'Night guard Walter heard them coming in the dark and photographed five of the six. The other one got as far as the trophy.'],
    [4, 'Night guard Walter heard them coming in the dark and photographed four of the six. The other two got as far as the trophy.'],
    [0, 'Six people walked in last night. Night guard Walter says it was a quiet night. The trophy has not been seen since.'],
  ])('writes the story for %i catches', (caught, story) => {
    expect(wordsFor({ ...page, caught }).story).toBe(story);
  });

  it('uses the night guard when no name was given', () => {
    expect(wordsFor({ ...page, name: '', caught: 6 }).story).toBe(
      'The trophy is safe this morning. The night guard heard six people coming in the dark and photographed every one of them.',
    );
    expect(wordsFor({ ...page, name: '', caught: 0 }).story).toBe(
      'Six people walked in last night. The night guard says it was a quiet night. The trophy has not been seen since.',
    );
    expect(wordsFor({ ...page, name: '', caught: 5 }).story).toBe(
      'The night guard heard them coming in the dark and photographed five of the six. The other one got as far as the trophy.',
    );
    expect(wordsFor({ ...page, name: '', caught: 4 }).story).toBe(
      'The night guard heard them coming in the dark and photographed four of the six. The other two got as far as the trophy.',
    );
    expect(wordsFor({ ...page, name: '' }).caption).toBe('Stopped 2.8 metres from the trophy. Photo by the night guard.');
  });

  it('prints the same distance as the results page', () => {
    for (const distance of [2.8467, 2.85, 2.8549, 3.049, 0.6]) {
      const link = writeLink({ ...page, shot: { ...page.shot, distance } });
      expect(wordsFor(readLink(link)!).caption).toContain(`Stopped ${inMetres(distance)} metres`);
    }
  });

  it('formats the date and caption in British English', () => {
    expect(wordsFor(page)).toMatchObject({
      date: 'Saturday 26 December 2026',
      caption: 'Stopped 2.8 metres from the trophy. Photo by Walter.',
    });
  });
});
