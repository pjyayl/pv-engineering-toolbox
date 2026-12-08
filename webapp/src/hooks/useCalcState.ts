import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useProjects } from '../state/ProjectProvider';

/**
 * 项目感知的计算器参数持久化 Hook：
 * - 自动从当前活动项目读取并校验已保存参数（缺失字段自动回退 defaults）
 * - 任意字段修改立即写入当前项目并在 localStorage 持久化
 * - reset() 恢复默认值并清除该计算器在当前项目中的已保存记录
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

  useEffect(() => {
    setLocalState(getCalcState(calcId, defaultsRef.current));
  }, [activeProjectId, calcId, getCalcState]);

  const setField = useCallback(
    <K extends keyof T>(key: K, val: T[K]) => {
      setLocalState((prev) => {
        const next = { ...prev, [key]: val };
        setCalcState(calcId, next);
        return next;
      });
    },
    [calcId, setCalcState],
  );

  const setState: React.Dispatch<React.SetStateAction<T>> = useCallback(
    (action) => {
      setLocalState((prev) => {
        const next = typeof action === 'function' ? (action as (prevState: T) => T)(prev) : action;
        setCalcState(calcId, next);
        return next;
      });
    },
    [calcId, setCalcState],
  );

  const reset = useCallback(() => {
    const fresh = { ...defaultsRef.current };
    setLocalState(fresh);
    resetCalcState(calcId);
  }, [calcId, resetCalcState]);

  return { state, setField, setState, reset };
}
