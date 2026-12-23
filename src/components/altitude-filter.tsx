'use client';

import type { FC } from 'react';
import { ALTITUDE_STEPS } from '@/config';
import { fill } from '@/i18n/format';
import { useLocale, useMessages } from '@/i18n/messages-provider';
import { altitudeStepFor, type FogBoundary } from '@/utils/fogBoundary';
import { formatAltitude } from '@/utils/formatAltitude';
import { joinClasses } from '@/utils/joinClasses';
import { FogDot, useFogText } from './fog-hint';

type Props = {
  value: number;
  onChange: (altitude: number) => void;
  // The estimated fog line: the step that hides what lies below it is marked with the hint's dot
  boundary?: FogBoundary;
};

// Hides webcams and stations below the chosen altitude, e.g. to look above the fog
export const AltitudeFilter: FC<Props> = ({ value, onChange, boundary }) => {
  const { app } = useMessages();
  const locale = useLocale();
  const fogText = useFogText(boundary);
  const fogStep = boundary && altitudeStepFor(boundary.altitude);

  return (
    <fieldset className="flex rounded-[13px] bg-white/7">
      <legend className="sr-only">{app.altitudeLegend}</legend>
      {ALTITUDE_STEPS.map((step) => {
        const isOn = step === value;
        const altitude = formatAltitude(step, locale);
        const label = step === 0 ? app.altitudeAllLabel : fill(app.altitudeFrom, { altitude });

        return (
          <button
            key={step}
            type="button"
            aria-pressed={isOn}
            aria-label={boundary && step === fogStep ? `${label} (${fogText})` : label}
            data-test-id={`altitude-${step}`}
            onClick={() => onChange(step)}
            className={joinClasses([
              'signage flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[13px] text-sm transition-colors sm:pointer-fine:h-9',
              isOn ? 'bg-firn text-tinte' : 'text-firn/85 hover:bg-white/10',
            ])}
          >
            {boundary && step === fogStep && <FogDot kind={boundary.kind} className="size-[7px]" />}
            {step === 0 ? app.altitudeAll : fill(app.altitudeStep, { altitude })}
          </button>
        );
      })}
    </fieldset>
  );
};
