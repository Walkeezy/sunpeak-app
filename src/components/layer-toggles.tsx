'use client';

import type { FC } from 'react';
import { useMessages } from '@/i18n/messages-provider';
import { LAYERS, type LayerName, type LayerVisibility } from '@/layers';
import { joinClasses } from '@/utils/joinClasses';
import { CameraIcon } from './icons/camera';

type Props = {
  visibility: LayerVisibility;
  onToggle: (layer: LayerName) => void;
};

const stroke = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'shrink-0',
} as const;

const glyphs: Record<LayerName, FC> = {
  Webcams: () => <CameraIcon size={16} />,
  Temperature: () => (
    <svg aria-hidden="true" {...stroke}>
      <path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0z" />
    </svg>
  ),
  Sunshine: () => (
    <svg aria-hidden="true" {...stroke}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </svg>
  ),
  Wind: () => (
    <svg aria-hidden="true" {...stroke}>
      <path d="M3 9h10a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h6" />
    </svg>
  ),
};

// The layer name is the cookie key and test id; the label comes from the messages. On the narrowest phones the label
// sits under its glyph, so all four fit in one row; targets are 44px wherever a finger points
export const LayerToggles: FC<Props> = ({ visibility, onToggle }) => {
  const { app } = useMessages();

  return (
    <fieldset className="flex gap-0.5">
      <legend className="sr-only">{app.layersLegend}</legend>
      {LAYERS.map((layer) => {
        const Glyph = glyphs[layer];
        const isOn = visibility[layer];

        return (
          <button
            key={layer}
            type="button"
            aria-pressed={isOn}
            title={app.layers[layer]}
            data-test-id={`layer-toggle-${layer.toLowerCase()}`}
            onClick={() => onToggle(layer)}
            className={joinClasses([
              'signage flex h-12 min-w-0 flex-auto flex-col items-center justify-center gap-1 rounded-[13px] px-1 text-xs leading-none transition-colors',
              'min-[360px]:h-11 min-[360px]:flex-row min-[360px]:gap-1.5 min-[360px]:px-1.5 min-[360px]:text-[13px] sm:pointer-fine:h-9',
              isOn ? 'text-firn bg-white/16' : 'text-firn/60 hover:bg-white/10',
            ])}
          >
            <Glyph />
            <span>{app.layers[layer]}</span>
          </button>
        );
      })}
    </fieldset>
  );
};
