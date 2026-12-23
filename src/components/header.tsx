import type { FC, PropsWithChildren } from 'react';

// Header of the reading pages. Dark like the map's, and see-through, so the page scrolls under it
export const Header: FC<PropsWithChildren> = ({ children }) => (
  <header className="bg-tinte/90 text-firn sticky top-0 z-20 flex min-h-14 shrink-0 items-center gap-1 px-2 pt-[calc(env(safe-area-inset-top)+0.25rem)] pb-1 backdrop-blur-md">
    {children}
  </header>
);
