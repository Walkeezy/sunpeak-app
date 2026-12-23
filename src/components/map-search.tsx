'use client';

import NextLink from 'next/link';
import { type FC, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { fill } from '@/i18n/format';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import type { Webcam } from '@/services/webcamData';
import { formatWebcamCount } from '@/utils/formatWebcamCount';
import { joinClasses } from '@/utils/joinClasses';
import { webcamsPath } from '@/utils/paths';
import type { Place } from '@/utils/places';
import { clearRecentlyViewed, readRecentlyViewed, resolveRecentlyViewed } from '@/utils/recentlyViewed';
import { searchWebcams } from '@/utils/searchWebcams';
import { CameraIcon } from './icons/camera';
import { CloseIcon } from './icons/close';
import { PinIcon } from './icons/pin';
import { SearchIcon } from './icons/search';

type Props = {
  webcams: Webcam[];
  places: Place[];
  onSelectWebcam: (webcam: Webcam) => void;
  onSelectPlace: (place: Place) => void;
  onClose: () => void;
};

const resultClasses =
  'flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2 text-left outline-none hover:bg-white/10 focus:bg-white/10';

// Finds a webcam or a place by name and takes the map there. While the field is empty it offers the last viewed
// ones, so a known place is two taps away. Arrow keys walk from the field through the
// results, Enter takes the first result, Escape and a tap on the map close the panel
export const MapSearch: FC<Props> = ({ webcams, places, onSelectWebcam, onSelectPlace, onClose }) => {
  const { app, nav } = useMessages();
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const [recentEntries, setRecentEntries] = useState(readRecentlyViewed);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hasQuery = query.trim() !== '';
  const results = hasQuery ? searchWebcams(query, webcams, places) : resolveRecentlyViewed(recentEntries, webcams, places);

  // Read while rendering: once the panel is mounted, the field has already taken the focus
  const [previouslyFocused] = useState(() => document.activeElement);

  // Focus returns to where it was, usually the search button, when it is lost with the closing panel
  useEffect(
    () => () => {
      const isLost = document.activeElement === null || document.activeElement === document.body;

      if (isLost && previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    },
    [previouslyFocused],
  );

  useEffect(() => {
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const { target } = event;
      // The header's search button toggles the panel itself
      const isToggle = target instanceof Element && target.closest('[data-search-toggle]') !== null;

      if (target instanceof Node && !isToggle && !panelRef.current?.contains(target)) {
        onClose();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer);

    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [onClose]);

  const select = (index: number) => {
    const result = results[index];

    if (!result) {
      return;
    }

    if (result.kind === 'place') {
      onSelectPlace(result.place);
    } else {
      onSelectWebcam(result.webcam);
    }

    onClose();
  };

  const clearRecent = () => {
    clearRecentlyViewed();
    setRecentEntries([]);
    // The button disappears with the list
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();

      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
      return;
    }

    const stops = [...(panelRef.current?.querySelectorAll<HTMLElement>('input, [data-result]') ?? [])];
    const current = stops.indexOf(document.activeElement as HTMLElement);
    const next = stops[(current + (event.key === 'ArrowDown' ? 1 : stops.length - 1)) % stops.length];

    event.preventDefault();
    next?.focus();
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: the panel only routes arrow keys and Escape for the field and the results inside it
    <div
      ref={panelRef}
      data-test-id="map-search"
      onKeyDown={handleKeyDown}
      className="text-firn motion-safe:animate-rise pointer-events-auto flex w-full max-w-md flex-col gap-2"
    >
      <div className="flex items-center gap-1.5">
        <div className="glass flex h-12 min-w-0 grow items-center gap-2.5 rounded-full px-4">
          <span className="text-firn/70 flex shrink-0">
            <SearchIcon size={18} />
          </span>
          <input
            ref={inputRef}
            // A text field: the search type adds the browser's own clear button next to the panel's close button
            type="text"
            inputMode="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                select(0);
              }
            }}
            placeholder={app.searchPlaceholder}
            aria-label={app.search}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            // The panel only exists while the search is open, so the field takes the focus the button had
            // biome-ignore lint/a11y/noAutofocus: the search opens on an explicit tap or "/", focus belongs in the field
            autoFocus
            className="signage placeholder:text-firn/60 h-full min-w-0 grow bg-transparent text-base outline-none placeholder:font-normal placeholder:font-stretch-normal"
          />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={app.closeSearch}
          className="glass hover:bg-schiefer flex size-12 shrink-0 items-center justify-center rounded-full transition-colors"
        >
          <CloseIcon size={16} />
        </button>
      </div>

      <div className="glass overflow-hidden rounded-[22px]">
        {!hasQuery && results.length > 0 && (
          <div className="text-firn/70 flex items-center justify-between pt-1 pr-1 pl-3.5 text-[13px]">
            <span aria-hidden="true">{app.recentlyViewed}</span>
            <button
              type="button"
              onClick={clearRecent}
              aria-label={`${app.recentlyViewed}: ${app.clearRecentlyViewed}`}
              className="signage text-firn flex h-11 items-center rounded-full px-3 text-sm hover:bg-white/10 sm:pointer-fine:h-9"
            >
              {app.clearRecentlyViewed}
            </button>
          </div>
        )}

        {(hasQuery || results.length > 0) && (
          <ul
            className={joinClasses(['max-h-[50vh] overflow-y-auto', hasQuery ? 'py-1' : 'pb-1'])}
            aria-label={hasQuery ? app.search : app.recentlyViewed}
          >
            {results.length === 0 ? (
              <li className="text-firn/70 px-3.5 py-3 text-sm">{fill(app.searchNoResults, { query: query.trim() })}</li>
            ) : (
              results.map((result, index) => {
                const key = result.kind === 'place' ? `place-${result.place.slug}` : `webcam-${result.webcam.slug}`;
                const name = result.kind === 'place' ? result.place.name : result.webcam.name;
                const detail =
                  result.kind === 'place' ? formatWebcamCount(app, result.place.webcams.length) : result.webcam.city.trim();

                return (
                  <li key={key}>
                    <button type="button" data-result tabIndex={-1} onClick={() => select(index)} className={resultClasses}>
                      <span className="text-firn/70 flex shrink-0">
                        {result.kind === 'place' ? <PinIcon size={18} /> : <CameraIcon size={18} />}
                      </span>
                      <span className="signage min-w-0 grow truncate text-base">{name}</span>
                      {detail && <span className="text-firn/70 shrink-0 text-[13px]">{detail}</span>}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        )}

        <NextLink
          href={webcamsPath(locale)}
          className="group flex h-11 items-center border-t border-white/10 px-3.5 text-sm font-medium hover:bg-white/10"
        >
          <span className="decoration-sonne underline decoration-2 underline-offset-4 group-hover:decoration-current">
            {nav.allWebcams}
          </span>
        </NextLink>
      </div>
    </div>
  );
};
