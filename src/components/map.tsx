'use client';

import { Icon, type LatLngTuple, type Map as LeafletMap, latLngBounds } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { type FC, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AttributionControl, LayerGroup, MapContainer, Marker, Popup } from 'react-leaflet';
import {
  camIconSize,
  INITIAL_CENTER,
  INITIAL_ZOOM,
  MAP_ATTRIBUTION,
  MAP_FALLBACK_TILES_URL,
  MAP_STYLE_URL,
  MAX_BOUNDS,
  MAX_ZOOM,
  MIN_ZOOM,
} from '@/config';
import { fill } from '@/i18n/format';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import type { LayerName, LayerVisibility } from '@/layers';
import { mergeStations } from '@/services/stationData';
import type { SunshineData } from '@/services/sunshineData';
import type { TemperatureData } from '@/services/temperatureData';
import type { Webcam, WebcamData } from '@/services/webcamData';
import type { WindData } from '@/services/windData';
import { passesAltitudeFilter } from '@/utils/altitudeFilter';
import { fogBoundary } from '@/utils/fogBoundary';
import { nearestStation } from '@/utils/nearestStation';
import type { MapCenter } from '@/utils/parseMapCenter';
import { CAM_SEARCH_PARAM, mapPath, mapWithWebcamPath } from '@/utils/paths';
import { groupByPlace, type Place } from '@/utils/places';
import { saveLayerToCookie, saveMinAltitudeToCookie } from '@/utils/preferenceCookie';
import { saveRecentlyViewed } from '@/utils/recentlyViewed';
import { type Stack, stackWebcams } from '@/utils/stackWebcams';
import { AltitudeFilter } from './altitude-filter';
import { Cam } from './cam';
import { CamOverlay } from './cam-overlay';
import { FogHint } from './fog-hint';
import { LayerToggles } from './layer-toggles';
import { LocationControl } from './location-control';
import { MapEvents } from './map-events';
import { MapSearch } from './map-search';
import { StationDetails } from './station-details';
import { StationMarker } from './station-marker';
import { VectorTileLayer } from './vector-tile-layer';
import { WebcamStack } from './webcam-stack';
import { Wind } from './wind';

type Props = {
  webcamData: WebcamData;
  temperatureData: TemperatureData;
  windData: WindData;
  sunshineData: SunshineData;
  refreshQuery: string;
  center?: MapCenter;
  // Opened once the webcams are known, with the map centred on it; set when the page was requested as /?cam=…
  initialCamSlug?: string;
  // From the cookies, read during the server render
  layers: LayerVisibility;
  minAltitude: number;
  isSearchOpen: boolean;
  onSearchClose: () => void;
  onLocationError: () => void;
  // A short confirmation, shown as a toast over the map
  onNotice: (message: string) => void;
};

// Marks history entries this component pushed, so closing can go back instead of piling up entries
const CAM_HISTORY_KEY = 'sunpeakCam';

// Around a place's webcams when the map is fitted to them, so none sits under the header or the dock
const PLACE_PADDING_TOP_LEFT: [number, number] = [48, 72];
const PLACE_PADDING_BOTTOM_RIGHT: [number, number] = [48, 176];

// Around a stack's list when the map moves to show it whole
const STACK_PADDING_TOP_LEFT: [number, number] = [10, 64];
const STACK_PADDING_BOTTOM_RIGHT: [number, number] = [10, 176];

const camSlugFromUrl = () => new URLSearchParams(window.location.search).get(CAM_SEARCH_PARAM);

const locationIcon = new Icon({
  iconUrl: '/current-userlocation.svg',
  className: 'user-location-icon',
  iconSize: [36, 36],
  iconAnchor: [18, 36],
});

const WebcamMapComponent: FC<Props> = ({
  webcamData,
  temperatureData,
  windData,
  sunshineData,
  center,
  initialCamSlug,
  refreshQuery,
  layers,
  minAltitude: initialMinAltitude,
  isSearchOpen,
  onSearchClose,
  onLocationError,
  onNotice,
}) => {
  const locale = useLocale();
  const { app } = useMessages();
  // The Leaflet map, for flying to a search result; null until the container has mounted
  const [map, setMap] = useState<LeafletMap | null>(null);
  // The remembered view, or the default one on the first visit
  const initialZoom = center ? parseInt(center.zoom, 10) : INITIAL_ZOOM;
  // Decides which webcams share a thumbnail; follows the map once a zoom has ended
  const [zoom, setZoom] = useState(initialZoom);
  // The open list of a stack that no zoom pulls apart, by slug so it shows fresh pictures after a refresh
  const [activeStackSlugs, setActiveStackSlugs] = useState<string[] | undefined>(undefined);
  const [activeCam, setActiveCam] = useState<Webcam | undefined>(undefined);
  const initialCamOpened = useRef(false);
  const [location, setLocation] = useState<[number, number] | undefined>(undefined);
  // By id, so an open popup shows the new values after a refresh
  const [activeStationId, setActiveStationId] = useState<string | undefined>(undefined);
  const [visibility, setVisibility] = useState(layers);
  const [minAltitude, setMinAltitude] = useState(initialMinAltitude);
  // Waits here while a webcam is open, since its overlay covers the toast
  const [notice, setNotice] = useState<string | undefined>(undefined);

  const toggleLayer = (layer: LayerName) => {
    const isOn = !visibility[layer];
    saveLayerToCookie(layer, isOn);
    setVisibility((prev) => ({ ...prev, [layer]: isOn }));
  };

  const changeMinAltitude = useCallback((altitude: number) => {
    saveMinAltitudeToCookie(altitude);
    setMinAltitude(altitude);
  }, []);

  const isHighEnough = useCallback(
    (altitude: number | undefined) => passesAltitudeFilter(altitude, minAltitude),
    [minAltitude],
  );

  // Whatever was searched for or opened from a link must be on the map: lifts the altitude filter and turns the
  // webcam layer on where they would hide it, and says so
  const reveal = useCallback(
    (webcams: Webcam[], name: string) => {
      const isFilteredOut = webcams.some(({ altitude }) => !isHighEnough(altitude));

      if (isFilteredOut) {
        changeMinAltitude(0);
      }

      if (!visibility.Webcams) {
        saveLayerToCookie('Webcams', true);
        setVisibility((prev) => ({ ...prev, Webcams: true }));
      }

      if (isFilteredOut || !visibility.Webcams) {
        setNotice(fill(isFilteredOut ? app.altitudeFilterLifted : app.webcamsLayerShown, { name }));
      }
    },
    [app, visibility.Webcams, isHighEnough, changeMinAltitude],
  );

  useEffect(() => {
    if (notice && !activeCam) {
      onNotice(notice);
      setNotice(undefined);
    }
  }, [notice, activeCam, onNotice]);

  // The open webcam is mirrored in the URL (/?cam=…) so the view can be shared and the back button closes it.
  // Native pushState keeps this on the client; a router navigation would re-render the page on the server
  const openCam = useCallback(
    (webcam: Webcam) => {
      setActiveCam(webcam);
      saveRecentlyViewed({ kind: 'webcam', slug: webcam.slug });
      window.history.pushState({ [CAM_HISTORY_KEY]: true }, '', mapWithWebcamPath(locale, webcam.slug));
    },
    [locale],
  );

  // Stable, so the overlay's window listener isn't re-registered on every map render
  const closeCam = useCallback(() => {
    setActiveCam(undefined);

    if (window.history.state?.[CAM_HISTORY_KEY]) {
      // Our own entry: leave it so the back button isn't needed twice. The popstate handler sees no slug
      window.history.back();
    } else {
      // Opened from a shared link or a webcam page: just clean the URL
      window.history.replaceState(null, '', mapPath(locale));
    }
  }, [locale]);

  // The webcam from a shared link opens as soon as the webcam list is there, with the map on it. It wins over
  // the remembered view, so a shared link always shows its webcam
  useEffect(() => {
    if (!map || !initialCamSlug || initialCamOpened.current || webcamData.length === 0) {
      return;
    }

    initialCamOpened.current = true;

    const webcam = webcamData.find((candidate) => candidate.slug === initialCamSlug);

    if (webcam) {
      map.setView([webcam.latitude, webcam.longitude], MAX_ZOOM, { animate: false });
      setActiveCam(webcam);
      saveRecentlyViewed({ kind: 'webcam', slug: webcam.slug });
      reveal([webcam], webcam.name);
    }
  }, [map, initialCamSlug, webcamData, reveal]);

  // Browser back and forward move between the plain map and an open webcam
  useEffect(() => {
    const syncWithUrl = () => {
      const slug = camSlugFromUrl();
      setActiveCam(slug ? webcamData.find((webcam) => webcam.slug === slug) : undefined);
    };

    window.addEventListener('popstate', syncWithUrl);

    return () => window.removeEventListener('popstate', syncWithUrl);
  }, [webcamData]);

  // A search result: a webcam opens where it stands, a place fills the view with its webcams
  const showWebcam = useCallback(
    (webcam: Webcam) => {
      map?.setView([webcam.latitude, webcam.longitude], MAX_ZOOM);
      openCam(webcam);
      reveal([webcam], webcam.name);
    },
    [map, openCam, reveal],
  );

  const showPlace = useCallback(
    (place: Place) => {
      if (!map) {
        return;
      }

      if (place.webcams.length === 1) {
        map.setView([place.webcams[0].latitude, place.webcams[0].longitude], MAX_ZOOM);
      } else {
        const bounds = latLngBounds(place.webcams.map(({ latitude, longitude }): LatLngTuple => [latitude, longitude]));
        map.fitBounds(bounds, {
          paddingTopLeft: PLACE_PADDING_TOP_LEFT,
          paddingBottomRight: PLACE_PADDING_BOTTOM_RIGHT,
          maxZoom: MAX_ZOOM,
        });
      }

      saveRecentlyViewed({ kind: 'place', slug: place.slug });
      reveal(place.webcams, place.name);
    },
    [map, reveal],
  );

  const places = useMemo(() => groupByPlace(webcamData).places, [webcamData]);

  const stations = useMemo(
    () => mergeStations(temperatureData, windData, sunshineData),
    [temperatureData, windData, sunshineData],
  );
  const activeStation = activeStationId ? stations.get(activeStationId) : undefined;
  // The station nearest to the open webcam, for its caption
  const activeCamNearest = useMemo(
    () => activeCam && nearestStation(temperatureData, stations, activeCam),
    [activeCam, temperatureData, stations],
  );
  const boundary = useMemo(() => fogBoundary([...stations.values()]), [stations]);
  // Only measured sunshine tells where the fog ends; an inversion is too vague to rank webcams by
  const sunLine = boundary?.kind === 'sun' ? boundary.altitude : undefined;

  useEffect(() => {
    if (!map) {
      return;
    }

    const followZoom = () => setZoom(map.getZoom());
    followZoom();
    map.on('zoomend', followZoom);

    return () => {
      map.off('zoomend', followZoom);
    };
  }, [map]);

  // Webcams whose thumbnails would cover each other share the one of the highest
  const stacks = useMemo(
    () =>
      stackWebcams(
        webcamData.filter((webcam) => isHighEnough(webcam.altitude)),
        zoom,
        camIconSize(zoom),
      ),
    [webcamData, isHighEnough, zoom],
  );

  // A tap on a stack zooms in until its webcams stand apart. Where no zoom does that, it lists them
  const openStack = useCallback(
    ({ members }: Stack<Webcam>) => {
      const splitsWhenZoomed = zoom < MAX_ZOOM && stackWebcams(members, MAX_ZOOM, camIconSize(MAX_ZOOM)).length > 1;

      if (map && splitsWhenZoomed) {
        const bounds = latLngBounds(members.map(({ latitude, longitude }): LatLngTuple => [latitude, longitude]));
        map.fitBounds(bounds, {
          paddingTopLeft: PLACE_PADDING_TOP_LEFT,
          paddingBottomRight: PLACE_PADDING_BOTTOM_RIGHT,
          maxZoom: MAX_ZOOM,
        });
      } else {
        setActiveStackSlugs(members.map(({ slug }) => slug));
      }
    },
    [map, zoom],
  );

  const selectWebcam = useCallback(
    (webcam: Webcam) => {
      const stack = stacks.find(({ face }) => face.slug === webcam.slug);

      if (stack && stack.members.length > 1) {
        openStack(stack);
      } else {
        openCam(webcam);
      }
    },
    [stacks, openStack, openCam],
  );

  const allWebcams = useMemo(
    () =>
      stacks.map(({ face, members }) => (
        <Cam
          key={face.slug}
          webcam={face}
          refreshQuery={refreshQuery}
          isLow={sunLine !== undefined && face.altitude !== undefined && face.altitude < sunLine}
          count={members.length}
          onSelected={selectWebcam}
        />
      )),
    [stacks, refreshQuery, selectWebcam, sunLine],
  );

  const activeStack = useMemo(
    () => activeStackSlugs?.flatMap((slug) => webcamData.find((webcam) => webcam.slug === slug) ?? []),
    [activeStackSlugs, webcamData],
  );
  const closeStack = useCallback(() => setActiveStackSlugs(undefined), []);
  const stackPopupEvents = useMemo(() => ({ remove: closeStack }), [closeStack]);
  const openCamFromStack = useCallback(
    (webcam: Webcam) => {
      closeStack();
      openCam(webcam);
    },
    [closeStack, openCam],
  );
  const closeStation = useCallback(() => setActiveStationId(undefined), []);
  // Leaflet closes the popup itself on a map click; keep the state in step
  const stationPopupEvents = useMemo(() => ({ remove: closeStation }), [closeStation]);

  const allStations = useMemo(
    () =>
      [...stations.values()]
        .filter((station) => isHighEnough(station.altitude))
        .map((station) => (
          <StationMarker
            key={station.id}
            station={station}
            showTemperature={visibility.Temperature}
            showSunshine={visibility.Sunshine}
            onSelect={setActiveStationId}
          />
        )),
    [stations, visibility.Temperature, visibility.Sunshine, isHighEnough],
  );

  const allWinds = useMemo(
    () =>
      windData
        .filter((wind) => isHighEnough(wind.altitude))
        .map((wind) => <Wind key={wind.id} wind={wind} onSelect={setActiveStationId} />),
    [windData, isHighEnough],
  );

  const initialCenter: LatLngTuple = center ? [parseFloat(center.centerLat), parseFloat(center.centerLon)] : INITIAL_CENTER;

  return (
    <div className="relative h-full w-full">
      {activeCam && (
        <CamOverlay
          key={activeCam.slug}
          webcam={activeCam}
          nearest={activeCamNearest}
          refreshQuery={refreshQuery}
          onClose={closeCam}
        />
      )}
      <MapContainer
        ref={setMap}
        center={initialCenter}
        zoom={initialZoom}
        maxBounds={MAX_BOUNDS}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        style={{ height: '100%', width: '100%' }}
        attributionControl={false}
      >
        {/* Top right, opposite the zoom control, so the legend and locate button keep the bottom corners */}
        <AttributionControl position="topright" prefix={false} />
        <VectorTileLayer style={MAP_STYLE_URL} fallbackUrl={MAP_FALLBACK_TILES_URL} attribution={MAP_ATTRIBUTION} />
        {(visibility.Temperature || visibility.Sunshine) && <LayerGroup>{allStations}</LayerGroup>}
        {visibility.Wind && <LayerGroup>{allWinds}</LayerGroup>}
        {visibility.Webcams && <LayerGroup>{allWebcams}</LayerGroup>}
        {activeStation && (
          <Popup
            key={activeStation.id}
            position={[activeStation.latitude, activeStation.longitude]}
            offset={[0, -12]}
            closeButton={false}
            className="station-popup"
            eventHandlers={stationPopupEvents}
          >
            <StationDetails station={activeStation} onClose={closeStation} />
          </Popup>
        )}
        {activeStack && activeStack.length > 0 && (
          <Popup
            key={activeStack[0].slug}
            position={[activeStack[0].latitude, activeStack[0].longitude]}
            offset={[0, -camIconSize(zoom) / 2]}
            closeButton={false}
            className="station-popup"
            // Clear of the header and the dock, which float over the map
            autoPanPaddingTopLeft={STACK_PADDING_TOP_LEFT}
            autoPanPaddingBottomRight={STACK_PADDING_BOTTOM_RIGHT}
            eventHandlers={stackPopupEvents}
          >
            <WebcamStack
              webcams={activeStack}
              refreshQuery={refreshQuery}
              onSelect={openCamFromStack}
              onClose={closeStack}
            />
          </Popup>
        )}
        <MapEvents />
        {location && <Marker position={location} icon={locationIcon} />}
      </MapContainer>
      {isSearchOpen && (
        <>
          {/* Only dims: a tap outside the search still reaches the map and closes the panel */}
          <div className="bg-tinte/50 pointer-events-none absolute inset-0 z-[1055]" />
          <div className="pointer-events-none absolute inset-x-2.5 top-[calc(env(safe-area-inset-top)+3.75rem)] z-[1060] flex justify-center">
            <MapSearch
              webcams={webcamData}
              places={places}
              onSelectWebcam={showWebcam}
              onSelectPlace={showPlace}
              onClose={onSearchClose}
            />
          </div>
        </>
      )}
      {/* The dock spans the phone's width and keeps to the left corner on wider screens, the locate button above
          it or in the right corner. Between them the map stays in reach */}
      <div className="pointer-events-none absolute inset-x-2.5 bottom-[calc(env(safe-area-inset-bottom)+0.625rem)] z-[1000] flex flex-col items-end gap-2.5 sm:flex-row-reverse sm:justify-between">
        <LocationControl map={map} onLocationFound={setLocation} onLocationError={onLocationError} />
        <div className="glass text-firn pointer-events-auto flex w-full flex-col gap-2 rounded-[22px] p-2 sm:w-[23rem]">
          {boundary && <FogHint boundary={boundary} />}
          <AltitudeFilter value={minAltitude} onChange={changeMinAltitude} boundary={boundary} />
          <LayerToggles visibility={visibility} onToggle={toggleLayer} />
        </div>
      </div>
    </div>
  );
};

// Every prop is stable between the app's own state changes (toast, refresh), so skip those renders
export const WebcamMap = memo(WebcamMapComponent);
