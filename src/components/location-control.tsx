'use client';

import type { Map as LeafletMap, LocationEvent } from 'leaflet';
import { type FC, useEffect } from 'react';
import { MAX_ZOOM } from '@/config';
import { useMessages } from '@/i18n/messages-provider';

type Props = {
  // Null until the map has mounted
  map: LeafletMap | null;
  onLocationFound: (location: [number, number]) => void;
  onLocationError: () => void;
};

// Moves the map to where the user is. A button of the app rather than a Leaflet control, so it can sit on the dock
export const LocationControl: FC<Props> = ({ map, onLocationFound, onLocationError }) => {
  const label = useMessages().app.showLocation;

  useEffect(() => {
    if (!map) {
      return;
    }

    const handleLocationFound = (e: LocationEvent) => {
      onLocationFound([e.latlng.lat, e.latlng.lng]);
    };

    const handleLocationError = () => {
      onLocationError();
    };

    map.on('locationfound', handleLocationFound);
    map.on('locationerror', handleLocationError);

    return () => {
      map.off('locationfound', handleLocationFound);
      map.off('locationerror', handleLocationError);
    };
  }, [map, onLocationFound, onLocationError]);

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      data-test-id="locate-button"
      onClick={() => map?.locate({ setView: true, maxZoom: MAX_ZOOM })}
      className="glass text-firn pointer-events-auto flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-schiefer"
    >
      <svg
        aria-hidden="true"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="3" />
        <circle cx="12" cy="12" r="7.5" />
        <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22" />
      </svg>
    </button>
  );
};
