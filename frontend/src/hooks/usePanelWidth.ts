import { useCallback, useEffect, useState } from 'react';
import type { PointerEvent } from 'react';

const STORAGE_KEY = 'a-paulo:panel-width';
export const PANEL_MIN_WIDTH = 360;
const VIEWPORT_MARGIN = 48;

const clamp = (value: number) =>
  Math.round(Math.min(Math.max(value, PANEL_MIN_WIDTH), Math.max(PANEL_MIN_WIDTH, window.innerWidth - VIEWPORT_MARGIN)));

const readStored = (): number | null => {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw === null ? NaN : Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const store = (width: number | null) => {
  try {
    if (width === null) window.sessionStorage.removeItem(STORAGE_KEY);
    else window.sessionStorage.setItem(STORAGE_KEY, String(width));
  } catch {
    // Storage unavailable: keep the in-memory width only.
  }
};

/**
 * Mouse-resizable width for right-docked side panels. The width is a UI preference shared by
 * the view and edit panels and remembered for the browser session (tab); `null` means "use the default".
 */
export const usePanelWidth = (defaultWidth: number) => {
  const [storedWidth, setStoredWidth] = useState<number | null>(readStored);
  const [isDragging, setIsDragging] = useState(false);
  const width = clamp(storedWidth ?? defaultWidth);

  // Keep the panel inside the window when it shrinks.
  const [, setViewportTick] = useState(0);
  useEffect(() => {
    const onResize = () => setViewportTick((tick) => tick + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const onPointerDown = useCallback((event: PointerEvent<HTMLElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  }, []);

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!isDragging) return;
      // The panel is docked to the right edge, so its width is the distance from the pointer to it.
      setStoredWidth(clamp(window.innerWidth - event.clientX));
    },
    [isDragging],
  );

  const endDrag = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!isDragging) return;
      event.currentTarget.releasePointerCapture(event.pointerId);
      setIsDragging(false);
      store(storedWidth);
    },
    [isDragging, storedWidth],
  );

  const reset = useCallback(() => {
    setStoredWidth(null);
    store(null);
  }, []);

  return {
    width,
    isDragging,
    handleProps: { onPointerDown, onPointerMove, onPointerUp: endDrag, onPointerCancel: endDrag, onDoubleClick: reset },
  };
};
