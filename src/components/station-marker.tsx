import { DivIcon } from 'leaflet';
import { type FC, useMemo } from 'react';
import { Marker } from 'react-leaflet';
import type { Station } from '@/services/stationData';
import { isSunny } from '@/utils/stationReadings';
import { temperatureLabel } from '@/utils/temperatureLabel';

type Props = {
  station: Station;
  showTemperature: boolean;
  showSunshine: boolean;
  onSelect: (stationId: string) => void;
};

// Room for a finger; the number itself is smaller
const ICON_SIZE: [number, number] = [48, 44];

const DOT_SHADOW = 'shadow-[0_0_3px_var(--color-tinte)]';

// Filled in the sun's yellow where the sun shines, a hollow ring where it was measured and does not
const sunDot = (inSun: boolean, size: string) =>
  `<span class="${size} ${DOT_SHADOW} shrink-0 rounded-full ${inSun ? 'bg-sonne' : 'border-firn/90 border-[1.5px]'}"></span>`;

// Plain markup rather than renderToString, which would ship React's server renderer to the browser. A dot and a
// number straight on the map: yellow in the sun, snow white otherwise
const stationIconHtml = (temperature: number | undefined, sunshine: number | undefined) => {
  const inSun = isSunny(sunshine);
  const dot = sunshine === undefined ? '' : sunDot(inSun, temperature === undefined ? 'size-3' : 'size-[7px]');
  const value = temperature === undefined ? '' : `<span>${temperature}°</span>`;

  return `<div class="flex h-full w-full cursor-pointer items-center justify-center select-none"><span class="station-value signage halo flex items-center gap-1 font-sans text-sm leading-none whitespace-nowrap ${inSun ? 'text-sonne' : 'text-firn'}">${dot}${value}</span></div>`;
};

// One marker per weather station for the temperature and sunshine layers; a tap opens the station popup
export const StationMarker: FC<Props> = ({ station, showTemperature, showSunshine, onSelect }) => {
  const temperature = showTemperature ? station.temperature : undefined;
  const sunshine = showSunshine ? station.sunshine : undefined;
  const hasContent = temperature !== undefined || sunshine !== undefined;

  const icon = useMemo(
    () => new DivIcon({ className: '', iconSize: ICON_SIZE, html: stationIconHtml(temperature, sunshine) }),
    [temperature, sunshine],
  );
  const eventHandlers = useMemo(() => ({ click: () => onSelect(station.id) }), [onSelect, station.id]);

  if (!hasContent) {
    return null;
  }

  const label =
    station.temperature === undefined
      ? (station.name ?? station.id)
      : temperatureLabel({ ...station, value: station.temperature, stationName: station.name });

  return (
    <Marker
      position={[station.latitude, station.longitude]}
      icon={icon}
      title={label}
      alt={label}
      // The station popup is a touch convenience; the values are in the title for keyboard and screen reader users
      keyboard={false}
      eventHandlers={eventHandlers}
      riseOnHover
    />
  );
};
