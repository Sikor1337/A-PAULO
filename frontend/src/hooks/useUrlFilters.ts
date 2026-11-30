import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

interface Options<T> {
  /** Whitelist of accepted values per key; anything else falls back to the default. */
  allowed?: Partial<Record<keyof T, readonly string[]>>;
  /** Custom validators per key; a rejected value falls back to the default. */
  validate?: Partial<Record<keyof T, (value: string) => boolean>>;
}

/** Filter state stored in the query string. Values equal to the default are removed from the URL. */
export function useUrlFilters<T extends Record<string, string>>(defaults: T, options: Options<T> = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { allowed, validate } = options;

  const values = useMemo(() => {
    const result: Record<string, string> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const raw = searchParams.get(key);
      if (raw === null || raw === '') continue;
      const whitelist = allowed?.[key as keyof T];
      if (whitelist && !whitelist.includes(raw)) continue;
      const validator = validate?.[key as keyof T];
      if (validator && !validator(raw)) continue;
      result[key] = raw;
    }
    return result as T;
  }, [searchParams, defaults, allowed, validate]);

  const setValue = useCallback(
    (key: keyof T, value: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (value === '' || value === defaults[key]) next.delete(key as string);
          else next.set(key as string, value);
          return next;
        },
        { replace: true },
      );
    },
    [defaults, setSearchParams],
  );

  /** Applies several keys in one update (separate setValue calls in one handler overwrite each other). */
  const setValues = useCallback(
    (patch: Partial<T>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(patch) as [string, string][]) {
            if (value === '' || value === defaults[key]) next.delete(key);
            else next.set(key, value);
          }
          return next;
        },
        { replace: true },
      );
    },
    [defaults, setSearchParams],
  );

  const clear = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const key of Object.keys(defaults)) next.delete(key);
        return next;
      },
      { replace: true },
    );
  }, [defaults, setSearchParams]);

  const activeCount = Object.keys(defaults).filter((key) => values[key] !== defaults[key]).length;

  return { values, setValue, setValues, clear, activeCount };
}
