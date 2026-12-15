import React, { useMemo } from 'react';
import { SharedValuesContext, SharedValues, SharedValuesKey, defaultSharedValues } from './sharedValues';
import { useProjects } from './ProjectProvider';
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
  const { activeProjectId } = useProjects();
  // 共享值必须随项目隔离：key 带项目 id，并通过 key 强制切项目时同步重挂 inner hook，消除切换瞬间的单帧串值窗口
  const storageKey = `${STORAGE_KEY}:${activeProjectId}`;
  return (
    <SharedValuesInner key={storageKey} storageKey={storageKey}>
      {children}
    </SharedValuesInner>
  );
}

function SharedValuesInner({ storageKey, children }: { storageKey: string; children: React.ReactNode }) {
  const [rawValues, setRawValues] = useLocalStorage<SharedValues>(storageKey, defaultSharedValues);

  const values = useMemo(() => sanitizeSharedValues(rawValues), [rawValues]);

  const api = useMemo(
    () => ({
      values,
      setValue: <K extends SharedValuesKey>(key: K, value: SharedValues[K]) => {
        setRawValues((prev) => {
          const clean = sanitizeSharedValues(prev);
          // 值没变时必须返回 prev 本身：返回新对象会让 Provider 每帧产生新 context，
          // 触发依赖 setValue 的 useEffect 再次写入，最终 stack 溢出（Maximum update depth）。
          return clean[key] === value ? prev : { ...clean, [key]: value };
        });
      },
    }),
    [values, setRawValues],
  );

  return <SharedValuesContext.Provider value={api}>{children}</SharedValuesContext.Provider>;
}
