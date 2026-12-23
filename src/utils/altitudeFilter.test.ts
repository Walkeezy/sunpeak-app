import { describe, expect, test } from 'vitest';
import { passesAltitudeFilter } from './altitudeFilter';

describe('passesAltitudeFilter', () => {
  test('passes everything without a filter', () => {
    expect(passesAltitudeFilter(585, 0)).toBe(true);
    expect(passesAltitudeFilter(undefined, 0)).toBe(true);
  });

  test('passes altitudes from the minimum up', () => {
    expect(passesAltitudeFilter(1499, 1500)).toBe(false);
    expect(passesAltitudeFilter(1500, 1500)).toBe(true);
    expect(passesAltitudeFilter(2865, 1500)).toBe(true);
  });

  test('holds back an unknown altitude', () => {
    expect(passesAltitudeFilter(undefined, 1500)).toBe(false);
  });
});
