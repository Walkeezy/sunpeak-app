import type { Webcam } from '@/services/webcamData';
import { findPlace, type Place } from './places';
import type { SearchResult } from './searchWebcams';

// Only what is needed to find it again; names and positions come from the current webcam list
export type RecentEntry = { kind: SearchResult['kind']; slug: string };

const MAX_RECENT_ENTRIES = 5;

const STORAGE_KEY = 'recentlyViewed';

const isRecentEntry = (value: unknown): value is RecentEntry => {
  const { kind, slug } = (value ?? {}) as Partial<RecentEntry>;

  return (kind === 'place' || kind === 'webcam') && typeof slug === 'string';
};

// Newest first. Kept in this browser only; empty when storage is blocked or holds something else
export const readRecentlyViewed = (): RecentEntry[] => {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');

    return Array.isArray(saved) ? saved.filter(isRecentEntry).slice(0, MAX_RECENT_ENTRIES) : [];
  } catch {
    return [];
  }
};

export const saveRecentlyViewed = ({ kind, slug }: RecentEntry) => {
  const others = readRecentlyViewed().filter((entry) => entry.kind !== kind || entry.slug !== slug);

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([{ kind, slug }, ...others].slice(0, MAX_RECENT_ENTRIES)));
  } catch {
    // Storage is blocked or full; the search works without it
  }
};

export const clearRecentlyViewed = () => {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is blocked, so there is nothing to clear
  }
};

// Entries that are no longer on the map drop out
export const resolveRecentlyViewed = (entries: RecentEntry[], webcams: Webcam[], places: Place[]): SearchResult[] =>
  entries.flatMap(({ kind, slug }): SearchResult[] => {
    if (kind === 'place') {
      const place = findPlace(places, slug);

      return place ? [{ kind, place }] : [];
    }

    const webcam = webcams.find((candidate) => candidate.slug === slug);

    return webcam ? [{ kind, webcam }] : [];
  });
