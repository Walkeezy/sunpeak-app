import type { Station } from '@/services/stationData';
import type { TemperatureData } from '@/services/temperatureData';
import { nearestMeasurement } from './nearestMeasurement';

export type NearestStation = { station: Station; distanceKm: number };

// Everything measured by the temperature station closest to a spot
export const nearestStation = (
  temperatures: TemperatureData,
  stations: Map<string, Station>,
  { latitude, longitude }: { latitude: number; longitude: number },
): NearestStation | undefined => {
  const nearest = nearestMeasurement(temperatures, latitude, longitude);
  const station = nearest && stations.get(nearest.measurement.id);

  return station && { station, distanceKm: nearest.distanceKm };
};
