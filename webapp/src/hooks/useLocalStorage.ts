import { useEffect, useState } from 'react';

/**
 * 与 localStorage 同步的 state hook：读取时做容错（无痕模式/禁用存储时不抛错），
 * 写入时静默忽略失败（例如存储已满）。供收藏、最近使用、主题设置等需要跨刷新保留的场景复用。
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 存储不可用（无痕模式 / 配额已满等），静默忽略，不影响当前会话使用
    }
  }, [key, value]);

  return [value, setValue];
}
