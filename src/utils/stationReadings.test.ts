import { describe, expect, test } from 'vitest';
import { de } from '@/messages/de';
import { en } from '@/messages/en';
import type { Station } from '@/services/stationData';
import { isSunny, stationFacts, stationReadings, stationReadingsLine, stationSource } from './stationReadings';

const arosa: Station = {
  id: 'ARO',
  name: 'Arosa',
  latitude: 46.79,
  longitude: 9.68,
  altitude: 1878,
  measuredAt: '2026-12-23T09:10:00Z',
  temperature: -4.2,
  gust: 45.4,
  direction: 315,
  sunshine: 8,
};

describe('stationReadings', () => {
  test('lists everything the station measured', () => {
    expect(stationReadings(arosa, de, 'de')).toEqual(['-4.2 °C', 'Böen 45 km/h aus Nordwest', 'Sonne 8 von 10 Min.']);
    expect(stationReadings(arosa, en, 'en')).toEqual([
      '-4.2 °C',
      'Gusts 45 km/h from the northwest',
      'Sunshine 8 of the last 10 min',
    ]);
  });

  test('leaves out what the station does not measure, but keeps zeros', () => {
    expect(stationReadings({ ...arosa, gust: undefined, temperature: 0, sunshine: 0 }, de, 'de')).toEqual([
      '0 °C',
      'Sonne 0 von 10 Min.',
    ]);
    expect(stationReadings({ ...arosa, direction: undefined, sunshine: undefined }, de, 'de')).toEqual([
      '-4.2 °C',
      'Böen 45 km/h',
    ]);
  });
});

describe('stationReadingsLine', () => {
  test('breaks between two readings only', () => {
    expect(stationReadingsLine(arosa, de, 'de').split(' ')).toEqual([
      '-4.2\u00a0°C\u00a0·',
      'Böen\u00a045\u00a0km/h\u00a0aus\u00a0Nordwest\u00a0·',
      'Sonne\u00a08\u00a0von\u00a010\u00a0Min.',
    ]);
  });
});

describe('stationSource', () => {
  test('names a station well below or above the webcam', () => {
    expect(stationSource(arosa, 6.2, 2865, de, 'de')).toBe('Arosa, 1’878 m ü. M. (987 m tiefer), 6 km · 10:10');
    expect(stationSource(arosa, 6.2, 800, en, 'en')).toBe('Arosa, 1,878 m above sea level (1,078 m higher), 6 km · 10:10');
  });

  test('mentions the difference from 200 m on', () => {
    expect(stationSource(arosa, 0.4, 2077, de, 'de')).toBe('Arosa, 1’878 m ü. M., weniger als 1 km · 10:10');
    expect(stationSource(arosa, 0.4, 2078, de, 'de')).toContain('(200 m tiefer)');
  });

  test('leaves out what is unknown', () => {
    expect(stationSource(arosa, 6.2, undefined, de, 'de')).toBe('Arosa, 1’878 m ü. M., 6 km · 10:10');
    expect(
      stationSource({ ...arosa, name: undefined, altitude: undefined, measuredAt: undefined }, 6.2, 2865, de, 'de'),
    ).toBe('Wetterstation, 6 km');
  });
});

describe('stationFacts', () => {
  test('pairs every reading with its label', () => {
    expect(stationFacts(arosa, de, 'de')).toEqual([
      { label: 'Temperatur', value: '-4.2 °C' },
      { label: 'Minuten Sonne', value: '8 von 10', isSunny: true },
      { label: 'Böen aus Nordwest', value: '45 km/h' },
    ]);
    expect(stationFacts(arosa, en, 'en')).toEqual([
      { label: 'Temperature', value: '-4.2 °C' },
      { label: 'minutes of sun', value: '8 of 10', isSunny: true },
      { label: 'Gusts from the northwest', value: '45 km/h' },
    ]);
  });

  test('leaves out what the station does not measure and names gusts without a direction', () => {
    expect(stationFacts({ ...arosa, temperature: undefined, direction: undefined, sunshine: 0 }, de, 'de')).toEqual([
      { label: 'Minuten Sonne', value: '0 von 10', isSunny: false },
      { label: 'Böen', value: '45 km/h' },
    ]);
  });
});

describe('isSunny', () => {
  test('counts a station as in the sun from five minutes out of ten', () => {
    expect([undefined, 0, 4, 5, 10].map(isSunny)).toEqual([false, false, false, true, true]);
  });
});
