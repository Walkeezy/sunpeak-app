import { describe, expect, test } from 'vitest';
import { mergeStations } from '@/services/stationData';
import { nearestStation } from './nearestStation';

const rothorn = { latitude: 46.75, longitude: 9.57 };
const arosa = { id: 'ARO', latitude: 46.79, longitude: 9.68 };
const chur = { id: 'CHU', latitude: 46.87, longitude: 9.53 };
const windOnly = { id: 'WIND', latitude: 46.75, longitude: 9.58 };

describe('nearestStation', () => {
  test('returns everything the closest temperature station measured', () => {
    const temperatures = [
      { ...chur, value: 3 },
      { ...arosa, value: -4 },
    ];
    const winds = [
      { ...arosa, value: 45, direction: 315 },
      { ...windOnly, value: 80 },
    ];
    const nearest = nearestStation(temperatures, mergeStations(temperatures, winds, [{ ...arosa, value: 8 }]), rothorn);

    expect(nearest?.station).toMatchObject({ id: 'ARO', temperature: -4, gust: 45, direction: 315, sunshine: 8 });
    expect(nearest?.distanceKm).toBeCloseTo(9.5, 0);
  });

  test('is undefined without temperatures', () => {
    expect(nearestStation([], mergeStations([], [{ ...windOnly, value: 80 }], []), rothorn)).toBeUndefined();
  });
});
