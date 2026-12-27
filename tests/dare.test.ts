import { describe, expect, it } from 'vitest';
import { dareNote, dareResult, readDare } from '../src/dare';

describe('dare links', () => {
  it.each(['beat=4820.Walter', '#beat=4820.Walter'])('reads %s', (text) => {
    expect(readDare(text)).toEqual({ score: 4820, name: 'Walter' });
  });

  it('reads an empty name', () => {
    expect(readDare('beat=4820.')).toEqual({ score: 4820, name: '' });
  });

  it.each(['Wal.ter', 'Walter Smith', 'Zoë'])('reads the name %s', (name) => {
    expect(readDare(`beat=4820.${encodeURIComponent(name)}`)?.name).toBe(name);
  });

  it.each([
    '',
    'beat=',
    'beat=abc.Walter',
    'beat=0.Walter',
    'beat=6001.Walter',
    `beat=4820.${'x'.repeat(13)}`,
    'beat=4820.%',
    'page=4820.Walter',
  ])('refuses %s', (text) => {
    expect(readDare(text)).toBeUndefined();
  });
});

describe('dare wording', () => {
  it('names the friend on the start screen', () => {
    expect(dareNote({ score: 4820, name: 'Walter' })).toBe('Walter got 4,820. Beat that.');
  });

  it('uses a general note when the friend has no name', () => {
    expect(dareNote({ score: 4820, name: '' })).toBe('Your friend got 4,820. Beat that.');
  });

  it.each([
    [{ score: 4820, name: 'Walter' }, 5140, 'You beat Walter by 320.'],
    [{ score: 4820, name: 'Walter' }, 4820, 'Level with Walter.'],
    [{ score: 4820, name: 'Walter' }, 4210, 'Walter is still 610 ahead.'],
    [{ score: 4820, name: '' }, 5140, 'You beat your friend by 320.'],
    [{ score: 4820, name: '' }, 4820, 'Level with your friend.'],
    [{ score: 4820, name: '' }, 4210, 'Your friend is still 610 ahead.'],
    [{ score: 4820, name: 'Walter' }, 3500, 'Walter is still 1,320 ahead.'],
    [{ score: 4680, name: 'Walter' }, 6000, 'You beat Walter by 1,320.'],
  ])('writes the result against %s at %i', (dare, total, result) => {
    expect(dareResult(dare, total)).toBe(result);
  });
});
