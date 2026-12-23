'use client';

import NextLink from 'next/link';
import { type FC, useEffect, useState } from 'react';
import { SITE_URL } from '@/config';
import { fill } from '@/i18n/format';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import type { Webcam } from '@/services/webcamData';
import { joinClasses } from '@/utils/joinClasses';
import type { NearestStation } from '@/utils/nearestStation';
import { webcamPagePath } from '@/utils/paths';
import { stationFacts, stationSource } from '@/utils/stationReadings';
import { webcamSubtitle } from '@/utils/webcamSubtitle';
import { CheckIcon } from './icons/check';
import { LinkIcon } from './icons/link';
import { ShareIcon } from './icons/share';

type Props = {
  webcam: Webcam;
  // The closest weather station, so the picture comes with numbers
  nearest?: NearestStation;
};

const textButtonClasses =
  'signage flex h-11 items-center gap-1.5 rounded-lg px-1.5 text-sm whitespace-nowrap transition-colors hover:bg-white/10';

// Under the picture of an open webcam: its name and place, what the nearest station measures, and where to go
// from here. The webcam's own page is the main way on; sharing and the webcam's site stay quiet beside it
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
    <div className="flex flex-col gap-5 p-5 pb-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8 sm:pb-5">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h2 className="signage text-[28px] leading-none text-balance">{name}</h2>
          {details && <p className="text-firn/70 text-[15px] leading-snug">{details}</p>}
        </div>
        {nearest && (
          <div data-test-id="caption-station" className="flex flex-col gap-2.5">
            <dl className="flex flex-wrap gap-x-6 gap-y-3">
              {stationFacts(nearest.station, messages, locale).map(({ label, value, isSunny }) => (
                <div key={label} className="flex flex-col-reverse gap-1.5">
                  <dt className="text-firn/70 text-xs leading-tight">{label}</dt>
                  <dd
                    className={joinClasses([
                      'signage flex items-center gap-1.5 text-[22px] leading-none whitespace-nowrap',
                      isSunny && 'text-sonne',
                    ])}
                  >
                    {isSunny && <span aria-hidden="true" className="bg-sonne size-2 shrink-0 rounded-full" />}
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-firn/70 text-[13px] leading-snug text-balance">
              {stationSource(nearest.station, nearest.distanceKm, webcam.altitude, messages, locale)}
            </p>
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 sm:w-[19rem]">
        <NextLink
          href={pagePath}
          className="signage bg-firn text-tinte flex h-12 items-center justify-center rounded-[14px] px-4 text-[15px] transition-colors hover:bg-white"
        >
          {app.webcamPage}
        </NextLink>
        <div className="flex justify-between">
          <span className="relative flex">
            <button
              type="button"
              onClick={() => {
                void share();
              }}
              className={textButtonClasses}
            >
              {copied ? <CheckIcon size={16} /> : <ShareIcon size={16} />}
              {app.share}
            </button>
            <span
              role="status"
              className={
                copied
                  ? 'signage bg-firn text-tinte absolute -top-7 left-1/2 -translate-x-1/2 rounded-md px-2 py-1 text-xs whitespace-nowrap shadow-md'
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
            className={textButtonClasses}
          >
            <LinkIcon />
            {app.webcamSite}
          </a>
        </div>
      </div>
    </div>
  );
};
