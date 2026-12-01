import { useEffect, useId, useRef, useState } from 'react';

export interface ShareLink {
  /** Popover heading, e.g. "Jeden stały link dla wszystkich kandydatów". */
  heading: string;
  description: string;
  url: string;
  isLoading: boolean;
}

/** "Udostępnij link" button with a popover that shows the public link and copies it. */
const ShareLinkButton = ({ heading, description, url, isLoading }: ShareLink) => {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopyFailed(false);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be refused (insecure context, permissions); let the user copy by hand.
      setCopyFailed(true);
      inputRef.current?.select();
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? popoverId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
      >
        Udostępnij link
      </button>
      {open && (
        <div
          id={popoverId}
          className="absolute right-0 z-30 mt-1 w-96 max-w-[90vw] space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-lg max-sm:fixed max-sm:inset-x-4 max-sm:w-auto max-sm:max-w-none"
        >
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{heading}</h3>
            <p className="mt-1 text-xs text-slate-600">{description}</p>
          </div>
          <input
            ref={inputRef}
            name="share-link"
            readOnly
            aria-label="Adres linku"
            value={isLoading ? '' : url}
            placeholder={isLoading ? 'Ładowanie linku…' : 'Nie udało się pobrać linku'}
            onFocus={(event) => event.currentTarget.select()}
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs text-slate-800"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={copy}
              disabled={!url}
              className="min-h-10 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {copied ? 'Skopiowano' : 'Kopiuj link'}
            </button>
            {copyFailed && <span role="alert" className="text-xs text-rose-700">Nie udało się skopiować. Zaznaczyłem link, skopiuj go ręcznie.</span>}
          </div>
        </div>
      )}
    </div>
  );
};

export default ShareLinkButton;
