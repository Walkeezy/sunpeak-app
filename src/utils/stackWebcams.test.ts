import { describe, expect, test } from 'vitest';
import { stackWebcams } from './stackWebcams';

const cam = (slug: string, latitude: number, longitude: number, altitude?: number) => ({
  slug,
  latitude,
  longitude,
  altitude,
});

// At zoom 10 a pixel is about 0.0014° of longitude, so 0.02° is some 15px and 0.2° some 146px
const weisshorn = cam('weisshorn', 46.79, 9.64, 2653);
const hoernli = cam('hoernli', 46.79, 9.66, 2511);
const dorf = cam('dorf', 46.79, 9.84, 1775);

describe('stackWebcams', () => {
  test('gathers thumbnails that would cover each other under the highest webcam', () => {
    const stacks = stackWebcams([dorf, hoernli, weisshorn], 10, 36);

    expect(stacks.map(({ face, members }) => [face.slug, members.map(({ slug }) => slug)])).toEqual([
      ['weisshorn', ['weisshorn', 'hoernli']],
      ['dorf', ['dorf']],
    ]);
  });

  test('lets go of a stack once the zoom has moved its webcams apart', () => {
    // Three levels further in, the 15px have grown to some 117px
    expect(stackWebcams([hoernli, weisshorn], 13, 64).map(({ face }) => face.slug)).toEqual(['weisshorn', 'hoernli']);
  });

  test('keeps webcams at the same spot together at every zoom', () => {
    const second = cam('weisshorn-2', 46.79, 9.64, 2653);

    expect(stackWebcams([second, weisshorn], 13, 64)).toEqual([{ face: weisshorn, members: [weisshorn, second] }]);
  });

  test('leaves thumbnails apart that only touch at the edges', () => {
    // 0.045° are some 33px at zoom 10: closer than a 36px thumbnail is wide, but not by enough to hide either
    const neighbour = cam('neighbour', 46.79, 9.685, 2000);

    expect(stackWebcams([weisshorn, neighbour], 10, 36)).toHaveLength(2);
  });

  test('puts webcams without a known altitude under the others', () => {
    const unknown = cam('unknown', 46.79, 9.64);

    const low = cam('low', 46.79, 9.64, 600);

    expect(stackWebcams([unknown, low], 10, 36)).toEqual([{ face: low, members: [low, unknown] }]);
  });
});
