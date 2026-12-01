import { forwardRef, useId, useLayoutEffect, useRef } from 'react';
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

const LABEL = 'mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-slate-700';
const CONTROL =
  'w-full min-h-11 rounded-lg border border-slate-300 px-3 py-2 text-base outline-none sm:min-h-10 sm:text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';
/** Plain bordered control for hand-built forms that do not use TextInput. */
export const PLAIN_INPUT_CLASS =
  'mt-1 min-h-11 sm:min-h-10 w-full rounded-lg border border-gray-200 px-3 outline-none focus:border-indigo-500';
const ERROR_BORDER = 'border-red-500 bg-red-50';

interface FieldMessages {
  error?: string;
  /** Short helper text shown under the control. */
  hint?: string;
}

function ErrorText({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-xs font-semibold text-red-600">
      {message}
    </p>
  );
}

/** Ids + aria wiring shared by every labelled control. */
function useFieldA11y(explicitId: string | undefined, { error, hint, required }: FieldMessages & { required?: boolean }) {
  const generated = useId();
  const id = explicitId ?? generated;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  return {
    id,
    hintId,
    errorId,
    controlProps: { id, 'aria-required': required ? true : undefined, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy },
  };
}

interface FieldWrapProps extends FieldMessages {
  label?: string;
  /** Shows a small red asterisk after the label. */
  required?: boolean;
  htmlFor?: string;
  hintId?: string;
  errorId?: string;
  children: ReactNode;
}

/** Label + control + hint + inline error wrapper. */
export function Field({ label, error, hint, required, htmlFor, hintId = '', errorId = '', children }: FieldWrapProps) {
  return (
    <div>
      {label && (
        <label htmlFor={htmlFor} className={LABEL}>
          {/* The asterisk is CSS-generated, so it stays out of the label text; aria-required carries it. */}
          <span className={required ? "after:ml-0.5 after:align-top after:text-xs after:text-red-600 after:content-['*']" : undefined}>
            {label}
          </span>
        </label>
      )}
      {children}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs text-slate-500">
          {hint}
        </p>
      )}
      <ErrorText id={errorId} message={error} />
    </div>
  );
}

type FieldExtras = FieldMessages & { label?: string; required?: boolean };

type TextInputProps = InputHTMLAttributes<HTMLInputElement> & FieldExtras;

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  ({ label, error, hint, required, className = '', id: explicitId, ...rest }, ref) => {
    const a11y = useFieldA11y(explicitId, { error, hint, required });
    return (
      <Field label={label} error={error} hint={hint} required={required} htmlFor={a11y.id} hintId={a11y.hintId} errorId={a11y.errorId}>
        <input ref={ref} className={`${CONTROL} ${error ? ERROR_BORDER : ''} ${className}`} {...a11y.controlProps} {...rest} />
      </Field>
    );
  },
);
TextInput.displayName = 'TextInput';

type SelectInputProps = SelectHTMLAttributes<HTMLSelectElement> & FieldExtras;

export const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(
  ({ label, error, hint, required, className = '', children, id: explicitId, ...rest }, ref) => {
    const a11y = useFieldA11y(explicitId, { error, hint, required });
    return (
      <Field label={label} error={error} hint={hint} required={required} htmlFor={a11y.id} hintId={a11y.hintId} errorId={a11y.errorId}>
        <select ref={ref} className={`${CONTROL} bg-white ${error ? ERROR_BORDER : ''} ${className}`} {...a11y.controlProps} {...rest}>
          {children}
        </select>
      </Field>
    );
  },
);
SelectInput.displayName = 'SelectInput';

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> &
  FieldExtras & {
    /** Grows with its content instead of scrolling inside a fixed box. */
    autoGrow?: boolean;
  };

const fitHeight = (el: HTMLTextAreaElement) => {
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight + 2}px`;
};

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ label, error, hint, required, className = '', rows = 3, autoGrow = false, id: explicitId, onInput, ...rest }, ref) => {
    const a11y = useFieldA11y(explicitId, { error, hint, required });
    const inner = useRef<HTMLTextAreaElement | null>(null);
    const setRefs = (el: HTMLTextAreaElement | null) => {
      inner.current = el;
      if (typeof ref === 'function') ref(el);
      else if (ref) ref.current = el;
    };
    // Re-fit after every render so values restored by the form (defaults, reset) are measured too.
    useLayoutEffect(() => {
      if (autoGrow && inner.current) fitHeight(inner.current);
    });
    return (
      <Field label={label} error={error} hint={hint} required={required} htmlFor={a11y.id} hintId={a11y.hintId} errorId={a11y.errorId}>
        <textarea
          ref={setRefs}
          rows={rows}
          className={`${CONTROL} ${autoGrow ? 'overflow-hidden' : ''} resize-none ${error ? ERROR_BORDER : ''} ${className}`}
          onInput={(event) => {
            if (autoGrow) fitHeight(event.currentTarget);
            onInput?.(event);
          }}
          {...a11y.controlProps}
          {...rest}
        />
      </Field>
    );
  },
);
TextArea.displayName = 'TextArea';

type CheckboxProps = InputHTMLAttributes<HTMLInputElement> & { label: string };

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(({ label, className = '', ...rest }, ref) => (
  <label className="flex min-h-10 items-center gap-2 cursor-pointer">
    <input ref={ref} type="checkbox" className={`w-4 h-4 rounded ${className}`} {...rest} />
    <span className="text-sm font-medium text-gray-600">{label}</span>
  </label>
));
Checkbox.displayName = 'Checkbox';

type SwitchRowProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'> & {
  label: string;
};

/** Compact, whole-row clickable on/off switch for boolean fields. Height matches a text input. */
export const SwitchRow = forwardRef<HTMLInputElement, SwitchRowProps>(({ label, ...rest }, ref) => (
  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 hover:bg-slate-50">
    <span className="text-sm font-semibold text-slate-700">{label}</span>
    <span className="relative h-5 w-9 shrink-0">
      <input ref={ref} type="checkbox" role="switch" className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" {...rest} />
      <span className="absolute inset-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-indigo-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-indigo-600" />
      <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
    </span>
  </label>
));
SwitchRow.displayName = 'SwitchRow';
