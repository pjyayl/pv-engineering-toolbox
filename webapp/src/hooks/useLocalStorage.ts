import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * 与 localStorage 同步的 state hook：读取时做容错（无痕模式/禁用存储时不抛错）。
 *
 * 关键约束：
 * 1. 解析失败时**不**把默认值写回同一 key。否则一次坏 JSON 会在首帧 effect 里
 *    把用户的原始数据永久覆盖掉，且无法恢复。此时保留原始字符串，等用户真正修改值后再覆盖。
 * 2. key 变化（如按项目切换）时重新读取新 key 的值，否则会沿用上一个 key 的旧值。
 * 3. 语法合法但类型错误（如 locale 存了 "fr"、收藏存了对象）同样视为损坏 → 回落默认值，
 *    避免 `as T` 强转把坏类型带进渲染层导致整页白屏。校验器由调用方提供。
 * 4. 写入失败（配额满）不再静默吞掉：通过 onWriteError 回调上抛，调用方至少 Toast 一次。
 */

export interface UseLocalStorageOptions<T> {
  /** 返回 true 表示值合法；false 时回落默认值并标记损坏（不覆盖原始串） */
  validate?: (value: unknown) => value is T;
  /** 写入失败（配额满/无痕模式）时的回调，至少每 key 上抛一次由调用方提示用户 */
  onWriteError?: (key: string, error: unknown) => void;
}

export function useLocalStorage<T>(
  key: string,
  initialValue: T,
  options?: UseLocalStorageOptions<T>,
): [T, (value: T | ((prev: T) => T)) => void] {
  /** 读到坏数据时为 true：跳过写回，直到用户主动改动 */
  const corruptRef = useRef(false);
  const mountedRef = useRef(false);
  /** key 刚切换、值尚未落地时跳过写回，避免把上一个 key 的旧值写到新 key */
  const skipWriteRef = useRef(false);
  const validateRef = useRef(options?.validate);
  validateRef.current = options?.validate;
  const onWriteErrorRef = useRef(options?.onWriteError);
  onWriteErrorRef.current = options?.onWriteError;

  const readStored = useCallback((): { ok: boolean; value: T } => {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return { ok: true, value: initialValue };
      const parsed: unknown = JSON.parse(raw);
      const validate = validateRef.current;
      if (validate && !validate(parsed)) return { ok: false, value: initialValue };
      return { ok: true, value: parsed as T };
    } catch {
      return { ok: false, value: initialValue };
    }
    // initialValue 只在首次挂载时用，后续 key 变化在下方 effect 重读
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const [value, setValue] = useState<T>(() => {
    const r = readStored();
    if (!r.ok) corruptRef.current = true;
    return r.value;
  });

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    // key 变化：重新读取新 key 的值（切换项目时避免串用上一个项目的数据）
    skipWriteRef.current = true;
    const r = readStored();
    corruptRef.current = !r.ok;
    setValue(r.value);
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
    } catch (err) {
      // 配额满/无痕模式：不再静默吞掉，上抛给调用方提示（每 key 只报一次由调用方节流）
      onWriteErrorRef.current?.(key, err);
      // 无回调的调用方统一走全局事件，由 App 层节流 Toast，保证任何 key 写失败都可见
      try {
        window.dispatchEvent(new CustomEvent('pv-toolbox:storage-write-error', { detail: { key } }));
      } catch {
        // 事件派发失败不影响业务
      }
    }
  }, [key, value]);

  const setValueSafe = useCallback((next: T | ((prev: T) => T)) => {
    // 用户主动改动 → 解除保护，允许其覆盖掉那条坏数据
    corruptRef.current = false;
    setValue(next);
  }, []);

  return [value, setValueSafe];
}
