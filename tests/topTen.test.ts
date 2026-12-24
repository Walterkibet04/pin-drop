import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addedEntry, addEntry, makesTheList, readEntries, saveEntries, type Entry } from '../src/topTen';

let stored: string | null;

function entry(name: string, score: number): Entry {
  return { name, score, at: '2026-01-01T00:00:00.000Z', photo: 'data:image/jpeg;base64,photo' };
}

beforeEach(() => {
  stored = null;
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => { stored = value; },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the top ten', () => {
  it('sorts entries highest first', () => {
    const sorted = addEntry([entry('A', 30), entry('B', 10)], entry('C', 20));

    expect(sorted.map(({ name }) => name)).toEqual(['A', 'C', 'B']);
  });

  it('drops the lowest score when an eleventh entry is added', () => {
    const firstTen = Array.from({ length: 10 }, (_, index) => entry(`Player ${index}`, 100 - index));
    const sorted = addEntry(firstTen, entry('New player', 200));

    expect(sorted).toHaveLength(10);
    expect(sorted[0].name).toBe('New player');
    expect(sorted.some(({ name }) => name === 'Player 9')).toBe(false);
  });

  it('keeps the earlier entry above a later equal score', () => {
    const sorted = addEntry([entry('Earlier', 50)], entry('Later', 50));

    expect(sorted.map(({ name }) => name)).toEqual(['Earlier', 'Later']);
  });

  it('finds an added entry in the middle of the list', () => {
    const before = [entry('First', 30), entry('Third', 10)];
    const added = entry('Second', 20);

    expect(addedEntry(before, [before[0], added, before[1]])).toEqual(added);
  });

  it('finds an added entry when a full list drops one out', () => {
    const before = Array.from({ length: 10 }, (_, index) => entry(`Player ${index}`, 100 - index));
    const added = entry('New player', 200);
    const after = addEntry(before, added);

    expect(addedEntry(before, after)).toEqual(added);
  });

  it('returns undefined when nothing changed', () => {
    const entries = [entry('Player', 25)];

    expect(addedEntry(entries, entries)).toBeUndefined();
  });

  it('never lets a score of zero make the list', () => {
    expect(makesTheList([], 0)).toBe(false);
  });

  it('rejects a score below all ten stored scores', () => {
    const entries = Array.from({ length: 10 }, (_, index) => entry(`Player ${index}`, 100 - index));

    expect(makesTheList(entries, 1)).toBe(false);
  });

  it('returns an empty list when storage is damaged', () => {
    stored = '{not json';

    expect(readEntries()).toEqual([]);
  });

  it('saves and reads the list from local storage', () => {
    const entries = [entry('Player', 25)];
    saveEntries(entries);

    expect(readEntries()).toEqual(entries);
  });
});