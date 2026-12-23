'use client';

import type { FC } from 'react';
import { fill } from '@/i18n/format';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import type { FogBoundary } from '@/utils/fogBoundary';
import { formatAltitude } from '@/utils/formatAltitude';
import { joinClasses } from '@/utils/joinClasses';

type Props = {
  boundary: FogBoundary;
};

// "Sonne ab ca. 1’000 m" or "Wärmer ab ca. 1’000 m", for the line over the dock and the marked altitude step
export const useFogText = (boundary: FogBoundary | undefined): string | undefined => {
  const { app } = useMessages();
  const locale = useLocale();

  return (
    boundary &&
    fill(boundary.kind === 'sun' ? app.fogSun : app.fogInversion, { altitude: formatAltitude(boundary.altitude, locale) })
  );
};

// The sun's yellow where the sun was measured; an inversion is only a hint at it
export const FogDot: FC<{ kind: FogBoundary['kind']; className?: string }> = ({ kind, className }) => (
  <span
    aria-hidden="true"
    className={joinClasses(['shrink-0 rounded-full', kind === 'sun' ? 'bg-sonne' : 'bg-nebel', className])}
  />
);

// The estimated fog line in one sentence. The altitude step that hides what lies below it carries the same dot
export const FogHint: FC<Props> = ({ boundary }) => {
  const text = useFogText(boundary);

  return (
    <p data-test-id="fog-hint" className="flex items-center gap-2 px-2 pt-1 text-sm leading-tight">
      <FogDot kind={boundary.kind} className="size-2" />
      {text}
    </p>
  );
};
