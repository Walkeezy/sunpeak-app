import { DivIcon } from 'leaflet';
import { type FC, useMemo } from 'react';
import { Marker } from 'react-leaflet';
import type { Locale } from '@/i18n/config';
import { useLocale } from '@/i18n/messages-provider';
import type { Webcam } from '@/services/webcamData';
import { escapeHtml } from '@/utils/escapeHtml';
import { formatAltitude } from '@/utils/formatAltitude';
import { withRefreshQuery } from '@/utils/generateRefreshQuery';

type Props = {
  webcam: Webcam;
  refreshQuery: string;
  // Below the estimated fog line: drawn smaller and without its name
  isLow: boolean;
  onSelected: (webcam: Webcam) => void;
};

// Plain markup rather than renderToString, which would ship React's server renderer to the browser.
// The fallback icon underneath shows when the thumbnail can't be loaded
const thumbHtml = (thumbnail: string, refreshQuery: string) =>
  `<div class="webcam-thumb bg-schiefer h-full w-full cursor-pointer overflow-hidden bg-cover bg-center bg-no-repeat select-none" style="background-image:url(${escapeHtml(withRefreshQuery(thumbnail, refreshQuery))}),url(/webcam-fallback.svg);background-size:cover,50%"></div>`;

// Name and altitude under the thumbnail. placeCamLabels shows it where it covers nothing, higher webcams first
const labelHtml = (name: string, altitude: number | undefined, locale: Locale) =>
  `<span class="webcam-label signage halo" data-altitude="${altitude ?? ''}">${escapeHtml(name)}${altitude === undefined ? '' : ` <span class="text-firn/80 font-medium">${formatAltitude(altitude, locale)} m</span>`}</span>`;

export const Cam: FC<Props> = ({ webcam, refreshQuery, isLow, onSelected }) => {
  const locale = useLocale();
  const { thumbnail, name, altitude } = webcam;
  const icon = useMemo(
    () =>
      new DivIcon({
        className: isLow ? 'webcam-icon webcam-icon-low' : 'webcam-icon',
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        html: `${thumbHtml(thumbnail, refreshQuery)}${isLow ? '' : labelHtml(name, altitude, locale)}`,
      }),
    [thumbnail, name, altitude, locale, refreshQuery, isLow],
  );

  return (
    <Marker
      position={[webcam.latitude, webcam.longitude]}
      icon={icon}
      title={`${webcam.name}, ${webcam.city}`}
      alt={`${webcam.name}, ${webcam.city}`}
      eventHandlers={{
        click: () => onSelected(webcam),
      }}
      // Webcams are what the map is for, so they stay above the weather markers they overlap
      zIndexOffset={1000}
      riseOnHover
    />
  );
};
