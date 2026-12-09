import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 与 localStorage 同步的 state hook：读取时做容错（无痕模式/禁用存储时不抛错），
 * 写入时静默忽略失败（例如存储已满）。供收藏、最近使用、主题设置等需要跨刷新保留的场景复用。
 *
 * 关键约束：
 * 1. 解析失败时**不**把默认值写回同一 key。否则一次坏 JSON 会在首帧 effect 里
 *    把用户的原始数据永久覆盖掉，且无法恢复。此时保留原始字符串，等用户真正修改值后再覆盖。
 * 2. key 变化（如按项目切换）时重新读取新 key 的值，否则会沿用上一个 key 的旧值。
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  /** 读到坏数据时为 true：跳过写回，直到用户主动改动 */
  const corruptRef = useRef(false);
  const mountedRef = useRef(false);
  /** key 刚切换、值尚未落地时跳过写回，避免把上一个 key 的旧值写到新 key */
  const skipWriteRef = useRef(false);

  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return initialValue;
      return JSON.parse(raw) as T;
    } catch {
      corruptRef.current = true;
      return initialValue;
    }
  });

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    // key 变化：重新读取新 key 的值（切换项目时避免串用上一个项目的数据）
    skipWriteRef.current = true;
    try {
      const raw = window.localStorage.getItem(key);
      corruptRef.current = false;
      setValue(raw ? (JSON.parse(raw) as T) : initialValue);
    } catch {
      corruptRef.current = true;
      setValue(initialValue);
    }
    // initialValue 每次渲染都是新对象，只跟随 key 变化
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (skipWriteRef.current) {
      skipWriteRef.current = false;
      return;
    }
    if (corruptRef.current) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // 存储不可用（无痕模式 / 配额已满等），静默忽略，不影响当前会话使用
    }
  }, [key, value]);

  const setValueSafe = useCallback((next: T | ((prev: T) => T)) => {
    // 用户主动改动 → 解除保护，允许其覆盖掉那条坏数据
    corruptRef.current = false;
    setValue(next);
  }, []);

  return [value, setValueSafe];
}
