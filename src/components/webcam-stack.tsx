'use client';

import { type FC, useEffect, useRef, useState } from 'react';
import { fill } from '@/i18n/format';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import type { Webcam } from '@/services/webcamData';
import { formatAltitude } from '@/utils/formatAltitude';
import { withRefreshQuery } from '@/utils/generateRefreshQuery';
import { CloseIcon } from './icons/close';

type Props = {
  // The highest first
  webcams: Webcam[];
  refreshQuery: string;
  onSelect: (webcam: Webcam) => void;
  onClose: () => void;
};

// Content of a stack's popup: the webcams that share one thumbnail on the map because no zoom pulls them apart
export const WebcamStack: FC<Props> = ({ webcams, refreshQuery, onSelect, onClose }) => {
  const { app } = useMessages();
  const locale = useLocale();
  const listRef = useRef<HTMLUListElement>(null);
  // Read while rendering: once the list is mounted, its first row has taken the focus
  const [previouslyFocused] = useState(() => document.activeElement);

  // The list is the next step after the tap or the Enter key that opened it, so the first webcam takes the focus.
  // It returns to the stack's marker when it is lost with the closing list
  useEffect(() => {
    listRef.current?.querySelector('button')?.focus({ preventScroll: true });

    return () => {
      const isLost = document.activeElement === null || document.activeElement === document.body;

      if (isLost && previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [previouslyFocused]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only catches Escape from the buttons inside
    <div
      data-test-id="webcam-stack"
      className="text-firn w-56"
      // Leaflet closes its popups on Escape only while the map itself has the focus
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="signage py-1 text-base leading-tight">{fill(app.webcamStackHeading, { count: webcams.length })}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label={app.dismiss}
          className="-mt-3 -mr-3 flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10 sm:pointer-fine:-mt-2 sm:pointer-fine:-mr-2 sm:pointer-fine:size-9"
        >
          <CloseIcon size={14} />
        </button>
      </div>

      <ul ref={listRef} className="-mx-2 mt-1 max-h-[40dvh] overflow-y-auto">
        {webcams.map((webcam) => (
          <li key={webcam.slug}>
            <button
              type="button"
              onClick={() => onSelect(webcam)}
              // The focus ring sits inside the row: the scrolling list would cut off one around it
              className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left -outline-offset-2 hover:bg-white/10"
            >
              <span
                aria-hidden="true"
                className="bg-schiefer ring-firn/80 size-10 shrink-0 rounded-[12px] bg-cover bg-center ring-1"
                style={{
                  backgroundImage: `url(${JSON.stringify(withRefreshQuery(webcam.thumbnail, refreshQuery))}), url(/webcam-fallback.svg)`,
                  backgroundSize: 'cover, 50%',
                  backgroundRepeat: 'no-repeat',
                }}
              />
              <span className="min-w-0">
                <span className="signage block truncate text-[15px] leading-tight">{webcam.name}</span>
                {webcam.altitude !== undefined && (
                  <span className="text-firn/70 block text-sm">
                    {fill(app.webcamAltitude, { altitude: formatAltitude(webcam.altitude, locale) })}
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
