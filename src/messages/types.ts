import type { LayerName } from '@/layers';
import type { CompassPoint } from '@/utils/compassDirection';
import type { DataLoadError } from '@/utils/dataLoadErrorMessage';

// Every user-facing string. Values are plain strings so they can cross into client components;
// {name} placeholders are filled with fill() or rich() from @/i18n/format
export type Messages = {
  // Page titles and descriptions for search engines and link previews
  meta: {
    siteTitle: string;
    siteDescription: string;
    infoTitle: string;
    webcamsTitle: string;
    webcamsDescription: string;
    webcamTitle: string;
    webcamTitleWithCity: string;
    placeTitle: string;
    placeDescription: string;
    placeDescriptionOne: string;
    notFoundTitle: string;
  };
  // Header links, shared by every page
  nav: {
    backToMap: string;
    allWebcams: string;
    info: string;
    // Name of the other language, written in that language, e.g. "English" on the German pages
    otherLanguage: string;
  };
  // The map and its controls
  app: {
    refresh: string;
    updated: string;
    updatedAt: string;
    loadFailed: string;
    loadErrors: Record<DataLoadError, string>;
    locationFailed: string;
    dismiss: string;
    layersLegend: string;
    layers: Record<LayerName, string>;
    showLocation: string;
    closeWebcam: string;
    imageUnavailable: string;
    openWebcamSite: string;
    webcamAltitude: string;
    altitudeLegend: string;
    altitudeAll: string;
    altitudeAllLabel: string;
    altitudeStep: string;
    altitudeFrom: string;
    // Toasts when a search result or a shared link changes what the map hides
    altitudeFilterLifted: string;
    webcamsLayerShown: string;
    fogSun: string;
    fogInversion: string;
    // The status toast while the first data loads
    loading: string;
    // Title of the freshness chip in the header
    measurementsFrom: string;
    // The search for webcams and places
    search: string;
    searchPlaceholder: string;
    searchNoResults: string;
    // The last viewed places and webcams, listed while the search field is empty
    recentlyViewed: string;
    clearRecentlyViewed: string;
    closeSearch: string;
    webcamCountOne: string;
    webcamCount: string;
    // The caption under an open webcam
    captionTemperature: string;
    captionGusts: string;
    captionSunshine: string;
    // The readings as figures with a label each, in the open webcam
    captionSunValue: string;
    captionSunLabel: string;
    captionGustsFrom: string;
    captionLower: string;
    captionHigher: string;
    distanceUnderOneKm: string;
    distanceKm: string;
    share: string;
    linkCopied: string;
    webcamPage: string;
    webcamSite: string;
  };
  // The popup of a weather station on the map
  station: {
    fallbackName: string;
    altitude: string;
    temperature: string;
    gusts: string;
    gustFrom: string;
    gustSpeed: string;
    sunshine: string;
    sunshineMinutes: string;
    measuredAt: string;
    close: string;
    compass: Record<CompassPoint, string>;
  };
  info: {
    heading: string;
    intro: string;
    webcamsTerm: string;
    webcamsDetail: string;
    browseWebcams: string;
    weatherTerm: string;
    weatherDetail: string;
    meteoswissName: string;
    meteoswissUrl: string;
    altitudeTerm: string;
    altitudeDetail: string;
    sourceTerm: string;
    sourceDetail: string;
    sourceLink: string;
    feedback: string;
  };
  // The index of all webcams, grouped by place
  webcams: {
    heading: string;
    intro: string;
    mapLink: string;
    loadFailed: string;
    letterNav: string;
    elsewhere: string;
    webcamAlt: string;
    webcamAltWithCity: string;
  };
  // A place's page with all its webcams
  place: {
    heading: string;
    introOne: string;
    intro: string;
    altitudeOne: string;
    altitudeRange: string;
    cta: string;
    mapLink: string;
    openOnMap: string;
    nearby: string;
    webcamCountOne: string;
    webcamCount: string;
  };
  // A single webcam's page
  webcam: {
    description: string;
    descriptionWithCity: string;
    liveCaption: string;
    nearestStation: string;
    station: string;
    stationWithTime: string;
    stationFallback: string;
    distanceUnderOneKm: string;
    distanceKm: string;
    openOnMap: string;
    website: string;
    nearby: string;
    allInPlace: string;
    about: string;
    allWebcamsLink: string;
  };
  notFound: {
    heading: string;
    text: string;
    links: string;
    mapLink: string;
    webcamsLink: string;
  };
};

// The part of the messages client components read through MessagesProvider
export type ClientMessages = Pick<Messages, 'nav' | 'app' | 'station'>;
