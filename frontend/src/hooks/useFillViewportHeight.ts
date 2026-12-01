import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';

const BOTTOM_GAP_PX = 24;
const MIN_HEIGHT_PX = 240;

/**
 * Sizes a scroll container so it ends at the bottom of the window, whatever the screen height and
 * whatever sits above it (toolbar, filter chips, tabs). Returns a ref and the style to apply.
 */
export const useFillViewportHeight = <T extends HTMLElement>() => {
  const ref = useRef<T | null>(null);
  const [maxHeight, setMaxHeight] = useState<number | null>(null);

  const measure = useCallback(() => {
    const element = ref.current;
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY;
    const next = Math.max(MIN_HEIGHT_PX, Math.floor(window.innerHeight - top - BOTTOM_GAP_PX));
    setMaxHeight((current) => (current === next ? current : next));
  }, []);

  // Re-measure after every render: content above the container (filter chips) may have changed.
  useLayoutEffect(() => {
    measure();
  });

  useLayoutEffect(() => {
    window.addEventListener('resize', measure);
    // Layout above the container can shift without this component re-rendering (data loads, banners).
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(document.body);
    return () => {
      window.removeEventListener('resize', measure);
      observer?.disconnect();
    };
  }, [measure]);

  const style: CSSProperties | undefined = maxHeight === null ? undefined : { maxHeight };
  return [ref, style] as const;
};
