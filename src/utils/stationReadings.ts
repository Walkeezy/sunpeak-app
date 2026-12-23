import type { Locale } from '@/i18n/config';
import { fill } from '@/i18n/format';
import type { ClientMessages } from '@/messages/types';
import type { Station } from '@/services/stationData';
import { compassDirection } from './compassDirection';
import { formatAltitude } from './formatAltitude';
import { formatDistance } from './formatDistance';
import { formatMeasurementTime } from './temperatureLabel';

type Texts = Pick<ClientMessages, 'app' | 'station'>;

// From here on the station's weather can differ clearly from the webcam's: some 1.3 °C, often another side of the fog
const NOTABLE_ALTITUDE_DIFFERENCE = 200;

const NUMBER_LOCALES: Record<Locale, string> = { de: 'de-CH', en: 'en-GB' };

// "-4.2 °C", "Böen 45 km/h aus Nordwest", "Sonne 8 von 10 Min.": only what the station measures
export const stationReadings = ({ temperature, gust, direction, sunshine }: Station, t: Texts, locale: Locale): string[] => {
  const readings: string[] = [];

  if (temperature !== undefined) {
    const value = new Intl.NumberFormat(NUMBER_LOCALES[locale], { maximumFractionDigits: 1 }).format(temperature);
    readings.push(fill(t.app.captionTemperature, { value }));
  }

  if (gust !== undefined) {
    const speed = Math.round(gust);
    const gusts =
      direction === undefined
        ? fill(t.station.gustSpeed, { speed })
        : fill(t.station.gustFrom, { speed, direction: t.station.compass[compassDirection(direction)] });
    readings.push(fill(t.app.captionGusts, { gusts }));
  }

  if (sunshine !== undefined) {
    readings.push(fill(t.app.captionSunshine, { sunshine: fill(t.station.sunshineMinutes, { minutes: sunshine }) }));
  }

  return readings;
};

// Minutes of sunshine out of ten from which a station counts as in the sun
const SUNNY_MINUTES = 5;

export const isSunny = (sunshine: number | undefined): boolean => sunshine !== undefined && sunshine >= SUNNY_MINUTES;

type Fact = { label: string; value: string; isSunny?: boolean };

// The same readings as a figure with a label each, for the open webcam: "-4.2 °C" over "Temperatur"
export const stationFacts = ({ temperature, gust, direction, sunshine }: Station, t: Texts, locale: Locale): Fact[] => {
  const facts: Fact[] = [];

  if (temperature !== undefined) {
    const value = new Intl.NumberFormat(NUMBER_LOCALES[locale], { maximumFractionDigits: 1 }).format(temperature);
    facts.push({ label: t.station.temperature, value: fill(t.app.captionTemperature, { value }) });
  }

  if (sunshine !== undefined) {
    facts.push({
      label: t.app.captionSunLabel,
      value: fill(t.app.captionSunValue, { minutes: sunshine }),
      isSunny: isSunny(sunshine),
    });
  }

  if (gust !== undefined) {
    facts.push({
      label:
        direction === undefined
          ? t.station.gusts
          : fill(t.app.captionGustsFrom, { direction: t.station.compass[compassDirection(direction)] }),
      value: fill(t.station.gustSpeed, { speed: Math.round(gust) }),
    });
  }

  return facts;
};

// The readings on one line that only breaks between two of them, hence the no-break spaces
export const stationReadingsLine = (station: Station, t: Texts, locale: Locale): string =>
  stationReadings(station, t, locale)
    .map((reading) => reading.replaceAll(' ', '\u00a0'))
    .join('\u00a0· ');

// "Arosa, 1’878 m ü. M. (987 m tiefer), 6 km · 10:10": where and when the readings come from
export const stationSource = (
  { name, altitude, measuredAt }: Station,
  distanceKm: number,
  webcamAltitude: number | undefined,
  t: Texts,
  locale: Locale,
): string => {
  const parts = [name ?? t.station.fallbackName];

  if (altitude !== undefined) {
    const text = fill(t.station.altitude, { altitude: formatAltitude(altitude, locale) });
    const difference = webcamAltitude === undefined ? 0 : altitude - webcamAltitude;

    if (Math.abs(difference) >= NOTABLE_ALTITUDE_DIFFERENCE) {
      const comparison = fill(difference < 0 ? t.app.captionLower : t.app.captionHigher, {
        difference: formatAltitude(Math.abs(difference), locale),
      });
      parts.push(`${text} (${comparison})`);
    } else {
      parts.push(text);
    }
  }

  parts.push(formatDistance(t.app, distanceKm));

  return [parts.join(', '), formatMeasurementTime(measuredAt)].filter(Boolean).join(' · ');
};
