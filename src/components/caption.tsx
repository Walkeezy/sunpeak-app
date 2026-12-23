'use client';

import NextLink from 'next/link';
import { type FC, useEffect, useState } from 'react';
import { SITE_URL } from '@/config';
import { fill } from '@/i18n/format';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import type { Station } from '@/services/stationData';
import type { Webcam } from '@/services/webcamData';
import { webcamPagePath } from '@/utils/paths';
import { stationReadings, stationSource } from '@/utils/stationReadings';
import { webcamSubtitle } from '@/utils/webcamSubtitle';
import { iconButtonClasses } from './icon-button';
import { CheckIcon } from './icons/check';
import { LinkIcon } from './icons/link';
import { ShareIcon } from './icons/share';

export type NearestStation = { station: Station; distanceKm: number };

type Props = {
  webcam: Webcam;
  // The closest weather station, so the picture comes with numbers
  nearest?: NearestStation;
};

// Name over town and the nearest station's readings, quiet on the dimmed map; the yellow link icon is the only accent.
// The name leads to the webcam's own page, the share button hands that page on
export const Caption: FC<Props> = ({ webcam, nearest }) => {
  const messages = useMessages();
  const { app } = messages;
  const locale = useLocale();
  const [copied, setCopied] = useState(false);
  const { name, city, link, altitude, slug } = webcam;
  const details = webcamSubtitle({ city, altitude }, app.webcamAltitude, locale);
  const pagePath = webcamPagePath(locale, slug);

  useEffect(() => {
    if (!copied) {
      return;
    }

    const timeout = setTimeout(() => setCopied(false), 2000);

    return () => clearTimeout(timeout);
  }, [copied]);

  // The system share sheet where there is one, otherwise the link goes to the clipboard
  const share = async () => {
    const url = `${SITE_URL}${pagePath}`;
    const data = { title: name, url };

    if (typeof navigator.share === 'function' && (typeof navigator.canShare !== 'function' || navigator.canShare(data))) {
      try {
        await navigator.share(data);
      } catch {
        // Closing the sheet without sharing rejects; nothing to do
      }

      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch (error) {
      console.warn(error);
    }
  };

  return (
    // Its own backing, since on short phones it lies over the map's controls
    <div className="text-firn bg-nacht/85 mt-2 flex w-full max-w-xl flex-col items-center rounded-lg px-2 py-2">
      <div className="flex w-full items-center justify-center gap-1">
        <span className="flex min-w-0 flex-col leading-tight">
          <NextLink
            href={pagePath}
            title={app.webcamPage}
            className="signage decoration-sonne/60 hover:decoration-sonne truncate text-lg underline decoration-2 underline-offset-4 transition-colors"
          >
            {name}
          </NextLink>
          {details && <span className="text-firn/70 truncate text-sm">{details}</span>}
        </span>
        <span className="relative flex shrink-0">
          <button
            type="button"
            onClick={() => {
              void share();
            }}
            aria-label={app.share}
            title={app.share}
            className={iconButtonClasses}
          >
            {copied ? <CheckIcon size={18} /> : <ShareIcon size={18} />}
          </button>
          <span
            role="status"
            className={
              copied
                ? 'signage bg-firn text-tinte absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-1 text-xs shadow-md'
                : 'sr-only'
            }
          >
            {copied ? app.linkCopied : ''}
          </span>
        </span>
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={fill(app.openWebcamSite, { name })}
          title={fill(app.openWebcamSite, { name })}
          className={`${iconButtonClasses} text-sonne shrink-0`}
        >
          <LinkIcon />
        </a>
      </div>
      {nearest && (
        <div data-test-id="caption-station" className="mt-1 text-center text-sm text-balance">
          <p className="signage">
            {/* No-break spaces, so a line only breaks between two readings */}
            {stationReadings(nearest.station, messages, locale)
              .map((reading) => reading.replaceAll(' ', '\u00a0'))
              .join('\u00a0· ')}
          </p>
          <p className="text-firn/70">
            {stationSource(nearest.station, nearest.distanceKm, webcam.altitude, messages, locale)}
          </p>
        </div>
      )}
    </div>
  );
};
