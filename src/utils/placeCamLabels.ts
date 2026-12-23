type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// Picks the labels that cover neither a marker nor a label already picked; the labels come in order of priority
export const pickLabels = (labels: Box[], markers: Box[]): boolean[] => {
  const taken = [...markers];

  return labels.map((label) => {
    const isFree = !taken.some((box) => overlaps(box, label));

    if (isFree) {
      taken.push(label);
    }

    return isFree;
  });
};

const altitudeOf = (label: HTMLElement) => Number(label.dataset.altitude) || 0;

// Shows a webcam's name where there is room for it, the highest webcams first: on a foggy day those are the ones
// in the sun. Panning moves everything together, so this runs when the markers or the zoom change
export const placeCamLabels = (container: HTMLElement) => {
  const labels = [...container.querySelectorAll<HTMLElement>('.webcam-label')].toSorted(
    (a, b) => altitudeOf(b) - altitudeOf(a),
  );
  const markers = [...container.querySelectorAll<HTMLElement>('.webcam-thumb, .station-value')];
  // All reads before the first write, so the browser lays out once
  const shown = pickLabels(
    labels.map((label) => label.getBoundingClientRect()),
    markers.map((marker) => marker.getBoundingClientRect()),
  );

  for (const [index, label] of labels.entries()) {
    label.classList.toggle('is-shown', shown[index]);
  }
};
