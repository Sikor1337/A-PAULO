import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { useDialogBehavior } from '@/hooks/useDialogBehavior';

interface ModalProps {
  onClose: () => void;
  children: ReactNode;
  /** Tailwind max-width class for the card (default max-w-lg). */
  maxWidth?: string;
  /** Whether clicking the dark backdrop closes the modal (default true). */
  closeOnBackdrop?: boolean;
  /** Whether pressing Escape closes the modal (default true). */
  closeOnEscape?: boolean;
  /** Id of the element labelling the dialog; defaults to the first heading inside the card. */
  labelledBy?: string;
}

/** Centered dialog with a dark backdrop, focus trap and scroll lock. */
const Modal = ({
  onClose,
  children,
  maxWidth = 'max-w-lg',
  closeOnBackdrop = true,
  closeOnEscape = true,
  labelledBy,
}: ModalProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();

  useDialogBehavior(cardRef, { onEscape: closeOnEscape ? onClose : undefined });

  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (labelledBy) {
      card.setAttribute('aria-labelledby', labelledBy);
      return;
    }
    const heading = card.querySelector<HTMLElement>('h1, h2, h3');
    if (heading) {
      if (!heading.id) heading.id = `${generatedId}-title`;
      card.setAttribute('aria-labelledby', heading.id);
    } else {
      card.removeAttribute('aria-labelledby');
    }
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
      onClick={closeOnBackdrop ? onClose : undefined}
      role="presentation"
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-xl sm:p-8 ${maxWidth}`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
};

export default Modal;
