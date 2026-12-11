'use client';

import { useCallback, useMemo } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/**
 * Keeps list state (search, filters, page) in the URL so views are shareable,
 * survive refresh, and work with the browser back button.
 * Changing any filter other than `page` resets the page to 1.
 */
export function useQueryParams<T extends Record<string, string>>(defaults: T) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const serialized = searchParams.toString();

  const values = useMemo(() => {
    const params = new URLSearchParams(serialized);
    const out: Record<string, string> = { ...defaults };
    for (const key of Object.keys(defaults)) {
      const value = params.get(key);
      if (value !== null) out[key] = value;
    }
    return out as T;
  }, [serialized, defaults]);

  const update = useCallback(
    (patch: Partial<T>) => {
      const next = new URLSearchParams(serialized);
      for (const [key, value] of Object.entries(patch)) {
        if (value === undefined || value === '' || value === defaults[key]) next.delete(key);
        else next.set(key, String(value));
      }
      if (!('page' in patch)) next.delete('page');
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [serialized, defaults, router, pathname]
  );

  return [values, update] as const;
}
