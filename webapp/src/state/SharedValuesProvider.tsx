import React, { useMemo } from 'react';
import { SharedValuesContext, SharedValues, SharedValuesKey, defaultSharedValues } from './sharedValues';
import { useLocalStorage } from '../hooks/useLocalStorage';

const STORAGE_KEY = 'pv-toolbox:shared-values';

function sanitizeSharedValues(raw: unknown): SharedValues {
  const out: SharedValues = { ...defaultSharedValues };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const rec = raw as Record<string, unknown>;
  for (const key of Object.keys(defaultSharedValues) as SharedValuesKey[]) {
    const val = rec[key];
    out[key] = typeof val === 'number' && Number.isFinite(val) ? val : null;
  }
  return out;
}

export function SharedValuesProvider({ children }: { children: React.ReactNode }) {
  const [rawValues, setRawValues] = useLocalStorage<SharedValues>(STORAGE_KEY, defaultSharedValues);

  const values = useMemo(() => sanitizeSharedValues(rawValues), [rawValues]);

  const api = useMemo(
    () => ({
      values,
      setValue: <K extends SharedValuesKey>(key: K, value: SharedValues[K]) => {
        setRawValues((prev) => {
          const clean = sanitizeSharedValues(prev);
          return clean[key] === value ? clean : { ...clean, [key]: value };
        });
      },
    }),
    [values, setRawValues],
  );

  return <SharedValuesContext.Provider value={api}>{children}</SharedValuesContext.Provider>;
}
