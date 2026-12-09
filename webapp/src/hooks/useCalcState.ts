import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useProjects } from '../state/ProjectProvider';

/**
 * 项目感知的计算器参数持久化 Hook：
 * - 自动从当前活动项目读取并校验已保存参数（缺失字段自动回退 defaults）
 * - 任意字段修改立即写入当前项目并在 localStorage 持久化
 * - reset() 恢复默认值并清除该计算器在当前项目中的已保存记录
 *
 * 注意：落库（setCalcState，属于另一个 Provider 的 setState）必须在 state updater 之外调用。
 * 在 updater 内调用旁路 setState 违反 React 约定，StrictMode 下 updater 会被调用两次，
 * 导致重复落库；同时 updater 必须是纯函数才能保证并发渲染下的正确性。
 */
export function useCalcState<T extends Record<string, any>>(
  calcId: string,
  defaults: T,
): {
  state: T;
  setField: <K extends keyof T>(key: K, val: T[K]) => void;
  setState: React.Dispatch<React.SetStateAction<T>>;
  reset: () => void;
} {
  const { activeProjectId, getCalcState, setCalcState, resetCalcState } = useProjects();
  const defaultsRef = useRef(defaults);
  defaultsRef.current = defaults;

  const [state, setLocalState] = useState<T>(() => getCalcState(calcId, defaults));

  /** 当前值的镜像，供事件回调同步计算 next（避免在 updater 里做副作用） */
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const next = getCalcState(calcId, defaultsRef.current);
    stateRef.current = next;
    setLocalState(next);
  }, [activeProjectId, calcId, getCalcState]);

  const setState: React.Dispatch<React.SetStateAction<T>> = useCallback(
    (action) => {
      const prev = stateRef.current;
      const next = typeof action === 'function' ? (action as (prevState: T) => T)(prev) : action;
      stateRef.current = next;
      setLocalState(next);
      setCalcState(calcId, next);
    },
    [calcId, setCalcState],
  );

  const setField = useCallback(
    <K extends keyof T>(key: K, val: T[K]) => {
      const next = { ...stateRef.current, [key]: val };
      stateRef.current = next;
      setLocalState(next);
      setCalcState(calcId, next);
    },
    [calcId, setCalcState],
  );

  const reset = useCallback(() => {
    const fresh = { ...defaultsRef.current };
    stateRef.current = fresh;
    setLocalState(fresh);
    resetCalcState(calcId);
  }, [calcId, resetCalcState]);

  return { state, setField, setState, reset };
}
