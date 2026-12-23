// Without a filter everything passes; with one, an unknown altitude doesn't
export const passesAltitudeFilter = (altitude: number | undefined, minAltitude: number): boolean =>
  minAltitude === 0 || (altitude !== undefined && altitude >= minAltitude);
