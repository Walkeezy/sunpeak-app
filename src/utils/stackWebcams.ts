type Spot = { slug: string; latitude: number; longitude: number; altitude?: number };

// The face is the highest webcam and the first member
export type Stack<T> = { face: T; members: T[] };

// How close two thumbnails' centres may come, as a share of their size, before they share one thumbnail. Below 1,
// so neighbours that only touch at the edges stay apart: both are still easy to see and to tap
const STACK_DISTANCE = 0.8;

const TILE_SIZE = 256;

// Where a spot lies on the map at a zoom level, in pixels: the Web Mercator projection the map draws with
const pixelOf = ({ latitude, longitude }: Spot, zoom: number) => {
  const scale = TILE_SIZE * 2 ** zoom;
  const sin = Math.sin((latitude * Math.PI) / 180);

  return {
    x: (scale * (longitude + 180)) / 360,
    y: scale * (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)),
  };
};

// Gathers the webcams whose thumbnails of the given size would cover each other at a zoom level. The highest
// webcam of a stack is its face: on a foggy day that is the one most likely in the sun
export const stackWebcams = <T extends Spot>(webcams: T[], zoom: number, size: number): Stack<T>[] => {
  const reach = size * STACK_DISTANCE;
  const sorted = webcams.toSorted(
    (a, b) => (b.altitude ?? -Infinity) - (a.altitude ?? -Infinity) || a.slug.localeCompare(b.slug),
  );
  const stacks: (Stack<T> & { x: number; y: number })[] = [];

  for (const webcam of sorted) {
    const { x, y } = pixelOf(webcam, zoom);
    const stack = stacks.find((candidate) => Math.abs(candidate.x - x) < reach && Math.abs(candidate.y - y) < reach);

    if (stack) {
      stack.members.push(webcam);
    } else {
      stacks.push({ face: webcam, members: [webcam], x, y });
    }
  }

  return stacks.map(({ face, members }) => ({ face, members }));
};
