import type { FC } from 'react';
import { joinClasses } from '@/utils/joinClasses';
import type { Fact } from '@/utils/stationReadings';

type Props = {
  facts: Fact[];
};

// A station's readings as figures with a label each; the sun's yellow marks a station in the sun
export const StationFacts: FC<Props> = ({ facts }) => (
  <dl className="flex flex-wrap gap-x-6 gap-y-3">
    {facts.map(({ label, value, isSunny }) => (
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
);
