import { describe, expect, it } from 'vitest';
import { isLiveMessage } from '../src/live';

describe('live messages', () => {
  it('accepts a photo', () => {
    expect(isLiveMessage({
      kind: 'photo',
      photo: 'data:image/jpeg;base64,abc',
      name: 'Office plant',
      verdict: 'Front page!',
      points: 840,
      soft: false,
    })).toBe(true);
  });

  it('accepts a total', () => {
    expect(isLiveMessage({ kind: 'total', total: 840, headline: 'One of 6 on film' })).toBe(true);
  });

  it('accepts a clear message', () => {
    expect(isLiveMessage({ kind: 'clear' })).toBe(true);
  });

  it('rejects values that are not safe live messages', () => {
    expect(isLiveMessage(null)).toBe(false);
    expect(isLiveMessage('photo')).toBe(false);
    expect(isLiveMessage({ kind: 'unknown' })).toBe(false);
    expect(isLiveMessage({
      kind: 'photo', photo: 'https://example.com/photo.jpg', name: 'Someone', verdict: 'Lovely', points: 1, soft: false,
    })).toBe(false);
    expect(isLiveMessage({
      kind: 'photo', photo: 'data:image/jpeg;base64,abc', name: 'Someone', verdict: 'Lovely', points: '1', soft: false,
    })).toBe(false);
  });
});
