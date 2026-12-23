import { describe, expect, it } from 'vitest';
import { pickLabels } from './placeCamLabels';

const box = (left: number, top: number, width = 80, height = 16) => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

describe('pickLabels', () => {
  it('shows every label that has room', () => {
    expect(pickLabels([box(0, 0), box(0, 40), box(200, 0)], [])).toEqual([true, true, true]);
  });

  it('gives a contested spot to the label that comes first', () => {
    expect(pickLabels([box(0, 0), box(40, 8), box(79, 15)], [])).toEqual([true, false, false]);
  });

  it('keeps a label that only touches another', () => {
    expect(pickLabels([box(0, 0), box(80, 0), box(0, 16)], [])).toEqual([true, true, true]);
  });

  it('hides a label that would cover a marker', () => {
    expect(pickLabels([box(0, 0), box(200, 0)], [box(60, 4, 36, 36)])).toEqual([false, true]);
  });

  it('frees the spot of a hidden label for the next one', () => {
    // The first label loses to the marker, so the second may take the room next to it
    expect(pickLabels([box(0, 0), box(-70, 10)], [box(60, 0, 36, 36)])).toEqual([false, true]);
  });
});
