import { Children, type ReactNode } from 'react';
import { useBoundedCarousel } from '@/components/hooks/useBoundedCarousel';

/** Swipe / mouse-drag row on tablet and mobile, four-column grid on desktop. */
export default function HomeSlider({ children }: { children: ReactNode }) {
  const { trackRef } = useBoundedCarousel<HTMLDivElement>(Children.count(children));
  return <div className="home-slider-track" ref={trackRef}>{children}</div>;
}
