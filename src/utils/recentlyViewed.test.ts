import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Webcam } from '@/services/webcamData';
import { groupByPlace } from './places';
import { clearRecentlyViewed, readRecentlyViewed, resolveRecentlyViewed, saveRecentlyViewed } from './recentlyViewed';

const createStorage = () => {
  const values = new Map<string, string>();

  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
};

const blocked = () => {
  throw new Error('blocked');
};

describe('recentlyViewed', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('keeps the newest five, newest first', () => {
    for (const slug of ['a', 'b', 'c', 'd', 'e', 'f']) {
      saveRecentlyViewed({ kind: 'webcam', slug });
    }

    expect(readRecentlyViewed().map(({ slug }) => slug)).toEqual(['f', 'e', 'd', 'c', 'b']);
  });

  test('moves a repeated entry to the top and tells places from webcams', () => {
    saveRecentlyViewed({ kind: 'place', slug: 'chur' });
    saveRecentlyViewed({ kind: 'webcam', slug: 'chur' });
    saveRecentlyViewed({ kind: 'place', slug: 'chur' });

    expect(readRecentlyViewed()).toEqual([
      { kind: 'place', slug: 'chur' },
      { kind: 'webcam', slug: 'chur' },
    ]);
  });

  test('clears the list', () => {
    saveRecentlyViewed({ kind: 'place', slug: 'chur' });
    clearRecentlyViewed();

    expect(readRecentlyViewed()).toEqual([]);
  });

  test('ignores broken and foreign values', () => {
    window.localStorage.setItem('recentlyViewed', '{not json');
    expect(readRecentlyViewed()).toEqual([]);

    window.localStorage.setItem('recentlyViewed', '{"kind":"place"}');
    expect(readRecentlyViewed()).toEqual([]);

    window.localStorage.setItem('recentlyViewed', '[null, {"kind":"other","slug":"a"}, {"kind":"place","slug":"chur"}]');
    expect(readRecentlyViewed()).toEqual([{ kind: 'place', slug: 'chur' }]);
  });

  test('does without blocked storage', () => {
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked, removeItem: blocked });

    saveRecentlyViewed({ kind: 'place', slug: 'chur' });
    clearRecentlyViewed();

    expect(readRecentlyViewed()).toEqual([]);
  });
});

describe('resolveRecentlyViewed', () => {
  test('finds the places and webcams in order and drops what is gone', () => {
    const rothorn = { slug: 'rothorn', name: 'Rothorn', city: 'Lenzerheide', latitude: 46.75, longitude: 9.57 } as Webcam;
    const { places } = groupByPlace([rothorn]);

    expect(
      resolveRecentlyViewed(
        [
          { kind: 'webcam', slug: 'rothorn' },
          { kind: 'webcam', slug: 'gone' },
          { kind: 'place', slug: 'lenzerheide' },
          { kind: 'place', slug: 'gone' },
        ],
        [rothorn],
        places,
      ),
    ).toEqual([
      { kind: 'webcam', webcam: rothorn },
      { kind: 'place', place: places[0] },
    ]);
  });
});
