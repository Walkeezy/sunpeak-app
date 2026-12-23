import type { Map as LeafletMap } from 'leaflet';
import { type FC, useEffect, useLayoutEffect } from 'react';
import { useMapEvents } from 'react-leaflet';
import { camIconSize } from '@/config';
import { placeCamLabels } from '@/utils/placeCamLabels';
import { saveCenterToCookie } from '@/utils/preferenceCookie';

const setCamSizeVariable = (map: LeafletMap) => {
  map.getContainer().style.setProperty('--cam-size', `${camIconSize(map.getZoom())}px`);
};

export const MapEvents: FC = () => {
  const map = useMapEvents({
    moveend: () => {
      const center = map.getCenter();
      saveCenterToCookie(center.lat.toString(), center.lng.toString(), map.getZoom().toString());
    },

    zoomend: () => {
      setCamSizeVariable(map);
    },
  });

  useLayoutEffect(() => {
    setCamSizeVariable(map);
  }, [map]);

  // The webcams' names are placed again whenever a marker comes or goes (a layer, the altitude filter, a refresh)
  // and after a zoom, which moves the markers apart or together. Watching the pane catches every such change,
  // whichever component caused it; the frame's delay gathers them and lets the new marker size apply first
  useEffect(() => {
    let frame = 0;

    const place = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => placeCamLabels(map.getContainer()));
    };

    const observer = new MutationObserver(place);
    observer.observe(map.getPanes().markerPane, { childList: true });
    map.on('zoomend', place);
    place();

    return () => {
      observer.disconnect();
      map.off('zoomend', place);
      cancelAnimationFrame(frame);
    };
  }, [map]);

  return null;
};
