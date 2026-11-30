import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

interface Options {
  onEscape?: () => void;
  lockScroll?: boolean;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Registered dialogs, oldest first. Only the last one reacts to keyboard events. */
const dialogStack: symbol[] = [];
let scrollLocks = 0;
let previousOverflow = '';

const lockBodyScroll = () => {
  if (scrollLocks === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  scrollLocks += 1;
};

const unlockBodyScroll = () => {
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks === 0) document.body.style.overflow = previousOverflow;
};

/**
 * Shared dialog behavior: focus trap, initial focus, focus return, body scroll lock
 * and Escape handling for the topmost dialog only.
 */
export const useDialogBehavior = (
  containerRef: RefObject<HTMLElement | null>,
  { onEscape, lockScroll = true }: Options = {},
) => {
  const onEscapeRef = useRef(onEscape);
  useEffect(() => {
    onEscapeRef.current = onEscape;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const token = Symbol('dialog');
    dialogStack.push(token);
    const previouslyFocused = document.activeElement as HTMLElement | null;
    if (lockScroll) lockBodyScroll();

    const getFocusable = () => Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
    const initial = getFocusable()[0];
    if (initial) {
      initial.focus();
    } else {
      container.tabIndex = -1;
      container.focus();
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (dialogStack[dialogStack.length - 1] !== token) return;
      if (event.key === 'Escape') {
        onEscapeRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !container.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !container.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      const index = dialogStack.indexOf(token);
      if (index >= 0) dialogStack.splice(index, 1);
      if (lockScroll) unlockBodyScroll();
      previouslyFocused?.focus?.();
    };
  }, [containerRef, lockScroll]);
};
