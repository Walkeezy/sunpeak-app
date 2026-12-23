import { DivIcon, type Marker as LeafletMarker } from 'leaflet';
import { type FC, useEffect, useMemo, useRef } from 'react';
import { Marker } from 'react-leaflet';
import type { Locale } from '@/i18n/config';
import { fill } from '@/i18n/format';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import type { Webcam } from '@/services/webcamData';
import { escapeHtml } from '@/utils/escapeHtml';
import { formatAltitude } from '@/utils/formatAltitude';
import { withRefreshQuery } from '@/utils/generateRefreshQuery';

type Props = {
  webcam: Webcam;
  refreshQuery: string;
  // Below the estimated fog line: drawn smaller and without its name
  isLow: boolean;
  // How many webcams this thumbnail stands for: more than one when theirs would cover each other
  count: number;
  onSelected: (webcam: Webcam) => void;
};

// Plain markup rather than renderToString, which would ship React's server renderer to the browser.
// The fallback icon underneath shows when the thumbnail can't be loaded
const thumbHtml = (thumbnail: string, refreshQuery: string) =>
  `<div class="webcam-thumb bg-schiefer h-full w-full cursor-pointer overflow-hidden bg-cover bg-center bg-no-repeat select-none" style="background-image:url(${escapeHtml(withRefreshQuery(thumbnail, refreshQuery))}),url(/webcam-fallback.svg);background-size:cover,50%"></div>`;

// Name and altitude under the thumbnail. placeCamLabels shows it where it covers nothing, higher webcams first
const labelHtml = (name: string, altitude: number | undefined, locale: Locale) =>
  `<span class="webcam-label signage halo" data-altitude="${altitude ?? ''}">${escapeHtml(name)}${altitude === undefined ? '' : ` <span class="text-firn/80 font-medium">${formatAltitude(altitude, locale)} m</span>`}</span>`;

// The number of webcams behind a stack's thumbnail
const countHtml = (count: number) => `<span class="webcam-count signage" aria-hidden="true">${count}</span>`;

export const Cam: FC<Props> = ({ webcam, refreshQuery, isLow, count, onSelected }) => {
  const locale = useLocale();
  const { app } = useMessages();
  const { thumbnail, name, altitude } = webcam;
  const isStack = count > 1;
  const icon = useMemo(
    () =>
      new DivIcon({
        className: ['webcam-icon', isLow && 'webcam-icon-low', isStack && 'webcam-icon-stack'].filter(Boolean).join(' '),
        iconSize: [36, 36],
        iconAnchor: [18, 18],
        html: `${thumbHtml(thumbnail, refreshQuery)}${isStack ? countHtml(count) : ''}${isLow ? '' : labelHtml(name, altitude, locale)}`,
      }),
    [thumbnail, name, altitude, locale, refreshQuery, isLow, isStack, count],
  );
  const title = isStack ? fill(app.webcamStack, { count, name }) : `${name}, ${webcam.city}`;
  const markerRef = useRef<LeafletMarker>(null);

  // Leaflet reads a marker's title only when it builds the marker, but a stack's changes as it grows or shrinks.
  // The marker keeps its element that way, and with it the keyboard's focus
  useEffect(() => {
    const marker = markerRef.current;

    if (marker) {
      marker.options.title = title;
      marker.options.alt = title;
      marker.getElement()?.setAttribute('title', title);
    }
  }, [title]);

  return (
    <Marker
      ref={markerRef}
      position={[webcam.latitude, webcam.longitude]}
      icon={icon}
      title={title}
      alt={title}
      eventHandlers={{
        click: () => onSelected(webcam),
        // The marker is a button for the keyboard too, but Leaflet only turns Enter into a click for its own popups
        keypress: ({ originalEvent }) => {
          if (originalEvent.key === 'Enter') {
            onSelected(webcam);
          }
        },
      }}
      // Webcams are what the map is for, so they stay above the weather markers they overlap
      zIndexOffset={1000}
      riseOnHover
    />
  );
};
