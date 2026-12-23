'use client';

import NextLink from 'next/link';
import type { FC, PropsWithChildren, ReactNode } from 'react';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import { joinClasses } from '@/utils/joinClasses';
import { infoPath, webcamsPath } from '@/utils/paths';
import { iconButtonClasses } from './icon-button';
import { InfoIcon } from './icons/info';
import { WebcamsIcon } from './icons/webcams';
import { LanguageSwitcher } from './language-switcher';
import { Logo } from './logo';

type Props = PropsWithChildren<{
  // Rendered in the header before the info link, e.g. the refresh button
  actions?: ReactNode;
  // Floats over the top of the map
  banner?: ReactNode;
}>;

// Page frame of the map: the map fills the screen, the header and the toast slot float over it
export const Shell: FC<Props> = ({ actions, banner, children }) => {
  const locale = useLocale();
  const { nav } = useMessages();

  return (
    <div className="absolute inset-0">
      {/* Only the logo and the buttons take taps; between and below them the map stays in reach */}
      <header className="from-tinte/90 text-firn pointer-events-none absolute inset-x-0 top-0 z-[1040] flex items-start gap-1 bg-linear-to-b to-transparent px-2 pt-[calc(env(safe-area-inset-top)+0.375rem)] pb-9">
        {/* On the narrowest phones the mark stands alone, so the buttons keep their size and the time its place */}
        <div className="flex h-11 items-center max-[350px]:[&_h1]:sr-only">
          <Logo />
        </div>
        <div className="pointer-events-auto ms-auto flex items-center">
          {actions}
          {/* A plain link to the index, so search engines find the webcam pages from the map. On phones the
              search panel carries the link, so the header keeps room for the freshness chip */}
          <NextLink
            href={webcamsPath(locale)}
            title={nav.allWebcams}
            aria-label={nav.allWebcams}
            className={joinClasses([iconButtonClasses, 'hidden sm:flex'])}
          >
            <WebcamsIcon />
          </NextLink>
          <LanguageSwitcher />
          <NextLink href={infoPath(locale)} title={nav.info} aria-label={nav.info} className={iconButtonClasses}>
            <InfoIcon />
          </NextLink>
        </div>
      </header>

      <main data-test-id="index-page" className="bg-nacht absolute inset-0">
        {children}
        {banner && (
          <div className="pointer-events-none absolute inset-x-3 top-[calc(env(safe-area-inset-top)+3.75rem)] z-[1050] flex justify-center">
            {banner}
          </div>
        )}
      </main>
    </div>
  );
};
