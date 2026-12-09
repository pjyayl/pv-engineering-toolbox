import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';

export interface ProjectRecord {
  id: string;
  name: string;
  updatedAt: number;
  calcStates: Record<string, Record<string, unknown>>;
}

interface ProjectStore {
  activeId: string;
  projects: ProjectRecord[];
}

const STORAGE_KEY = 'pv-toolbox:projects:v1';

function createDefaultProject(name = '默认项目'): ProjectRecord {
  return {
    id: 'default',
    name,
    updatedAt: Date.now(),
    calcStates: {},
  };
}

function makeProjectId(): string {
  return `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function sanitizeCalcState<T extends Record<string, unknown>>(
  saved: Record<string, unknown> | undefined,
  defaults: T,
): T {
  if (!saved || typeof saved !== 'object') return { ...defaults };
  const result: Record<string, unknown> = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const defVal = defaults[key];
    const savVal = saved[key];
    if (savVal === undefined || savVal === null) continue;
    if (Array.isArray(defVal)) {
      if (Array.isArray(savVal)) result[key] = savVal;
    } else if (typeof defVal === 'number') {
      if (typeof savVal === 'number' && Number.isFinite(savVal)) result[key] = savVal;
    } else if (typeof defVal === 'boolean') {
      if (typeof savVal === 'boolean') result[key] = savVal;
    } else if (typeof defVal === 'string') {
      if (typeof savVal === 'string') result[key] = savVal;
    } else if (typeof defVal === 'object' && defVal !== null) {
      if (typeof savVal === 'object' && !Array.isArray(savVal)) result[key] = savVal;
    }
  }
  return result as T;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

/**
 * 只保留可安全渲染的值（有限数字 / 字符串 / 布尔 / 及由它们组成的数组与对象）。
 * 导入文件里的 `null`、嵌套数组、函数等会让计算器在校验逻辑之前就抛错并白屏，这里统一剥离。
 */
function sanitizeImportedValue(v: unknown, depth = 0): unknown {
  if (depth > 3) return undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string' || typeof v === 'boolean') return v;
  if (Array.isArray(v)) {
    const arr: unknown[] = [];
    for (const item of v) {
      if (item === null || item === undefined) continue;
      if (typeof item === 'number' || typeof item === 'string' || typeof item === 'boolean') {
        if (typeof item === 'number' && !Number.isFinite(item)) continue;
        arr.push(item);
      } else if (isPlainObject(item)) {
        const obj: Record<string, unknown> = {};
        for (const [k, val] of Object.entries(item)) {
          const clean = sanitizeImportedValue(val, depth + 1);
          if (clean !== undefined) obj[k] = clean;
        }
        arr.push(obj);
      }
    }
    return arr;
  }
  if (isPlainObject(v)) {
    const obj: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v)) {
      const clean = sanitizeImportedValue(val, depth + 1);
      if (clean !== undefined) obj[k] = clean;
    }
    return obj;
  }
  return undefined;
}

export interface ProjectApi {
  projects: ProjectRecord[];
  activeProject: ProjectRecord;
  activeProjectId: string;
  createProject: (name: string) => ProjectRecord;
  switchProject: (id: string) => void;
  renameProject: (id: string, name: string) => void;
  deleteProject: (id: string) => boolean;
  getCalcState: <T extends Record<string, unknown>>(calcId: string, defaults: T) => T;
  setCalcState: <T extends Record<string, unknown>>(calcId: string, next: T) => void;
  resetCalcState: (calcId: string) => void;
  exportProjectJson: (id?: string) => string;
  importProjectJson: (raw: string) => { ok: boolean; project?: ProjectRecord; error?: string };
}

const ProjectContext = createContext<ProjectApi | null>(null);

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useLocalStorage<ProjectStore>(STORAGE_KEY, {
    activeId: 'default',
    projects: [createDefaultProject()],
  });

  const projects = useMemo(() => {
    if (!Array.isArray(store?.projects) || store.projects.length === 0) {
      return [createDefaultProject()];
    }
    const normalized = store.projects
      .filter((p): p is ProjectRecord => !!p && typeof p === 'object' && typeof p.id === 'string' && p.id.length > 0)
      .map((p) => ({
        id: p.id,
        name: typeof p.name === 'string' && p.name.trim() ? p.name : '未命名项目',
        updatedAt: typeof p.updatedAt === 'number' && Number.isFinite(p.updatedAt) ? p.updatedAt : Date.now(),
        calcStates:
          p.calcStates && typeof p.calcStates === 'object' && !Array.isArray(p.calcStates) ? p.calcStates : {},
      }));
    return normalized.length > 0 ? normalized : [createDefaultProject()];
  }, [store]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === store.activeId) ?? projects[0],
    [projects, store.activeId],
  );

  const activeProjectId = activeProject.id;

  const createProject = useCallback(
    (name: string) => {
      const trimmed = name.trim() || '未命名项目';
      const newProj: ProjectRecord = {
        id: makeProjectId(),
        name: trimmed,
        updatedAt: Date.now(),
        calcStates: {},
      };
      setStore((prev) => ({
        activeId: newProj.id,
        projects: [...(prev.projects?.length ? prev.projects : [createDefaultProject()]), newProj],
      }));
      return newProj;
    },
    [setStore],
  );

  const switchProject = useCallback(
    (id: string) => {
      setStore((prev) => {
        if (!prev.projects.some((p) => p.id === id)) return prev;
        return { ...prev, activeId: id };
      });
    },
    [setStore],
  );

  const renameProject = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setStore((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? { ...p, name: trimmed, updatedAt: Date.now() } : p)),
      }));
    },
    [setStore],
  );

  const deleteProject = useCallback(
    (id: string) => {
      if (projects.length <= 1) return false;
      setStore((prev) => {
        const remaining = prev.projects.filter((p) => p.id !== id);
        if (remaining.length === 0) {
          const fallback = createDefaultProject();
          return { activeId: fallback.id, projects: [fallback] };
        }
        const nextActive = prev.activeId === id ? remaining[0].id : prev.activeId;
        return { activeId: nextActive, projects: remaining };
      });
      return true;
    },
    [projects.length, setStore],
  );

  const getCalcState = useCallback(
    <T extends Record<string, unknown>>(calcId: string, defaults: T): T => {
      const proj = projects.find((p) => p.id === activeProjectId) ?? projects[0];
      return sanitizeCalcState(proj?.calcStates?.[calcId], defaults);
    },
    [projects, activeProjectId],
  );

  const setCalcState = useCallback(
    <T extends Record<string, unknown>>(calcId: string, next: T) => {
      setStore((prev) => {
        const list = prev.projects?.length ? prev.projects : [createDefaultProject()];
        const targetId = list.some((p) => p.id === prev.activeId) ? prev.activeId : list[0].id;
        return {
          activeId: targetId,
          projects: list.map((p) =>
            p.id === targetId
              ? {
                  ...p,
                  updatedAt: Date.now(),
                  calcStates: { ...p.calcStates, [calcId]: next },
                }
              : p,
          ),
        };
      });
    },
    [setStore],
  );

  const resetCalcState = useCallback(
    (calcId: string) => {
      setStore((prev) => {
        const list = prev.projects?.length ? prev.projects : [createDefaultProject()];
        const targetId = list.some((p) => p.id === prev.activeId) ? prev.activeId : list[0].id;
        return {
          activeId: targetId,
          projects: list.map((p) => {
            if (p.id !== targetId) return p;
            const nextStates = { ...p.calcStates };
            delete nextStates[calcId];
            return { ...p, updatedAt: Date.now(), calcStates: nextStates };
          }),
        };
      });
    },
    [setStore],
  );

  const exportProjectJson = useCallback(
    (id?: string) => {
      const target = (id ? projects.find((p) => p.id === id) : activeProject) ?? activeProject;
      return JSON.stringify(
        {
          schema: 'pv-engineering-toolbox-project',
          version: 1,
          exportedAt: new Date().toISOString(),
          project: {
            name: target.name,
            calcStates: target.calcStates,
          },
        },
        null,
        2,
      );
    },
    [projects, activeProject],
  );

  const importProjectJson = useCallback(
    (raw: string): { ok: boolean; project?: ProjectRecord; error?: string } => {
      try {
        const parsed = JSON.parse(raw) as {
          schema?: string;
          project?: { name?: string; calcStates?: Record<string, Record<string, unknown>> };
          name?: string;
          calcStates?: Record<string, Record<string, unknown>>;
        };
        const payload = parsed?.project ?? parsed;
        if (
          !payload ||
          typeof payload !== 'object' ||
          Array.isArray(payload) ||
          typeof payload.calcStates !== 'object' ||
          payload.calcStates === null ||
          Array.isArray(payload.calcStates)
        ) {
          return { ok: false, error: 'Invalid project file format' };
        }
        const validatedStates: Record<string, Record<string, unknown>> = {};
        for (const [calcId, rawState] of Object.entries(payload.calcStates)) {
          if (!isPlainObject(rawState)) continue;
          if (typeof calcId !== 'string' || !calcId || calcId.length > 64) continue;
          const clean: Record<string, unknown> = {};
          for (const [field, val] of Object.entries(rawState)) {
            const sanitized = sanitizeImportedValue(val);
            if (sanitized !== undefined) clean[field] = sanitized;
          }
          if (Object.keys(clean).length > 0) validatedStates[calcId] = clean;
        }
        const rawName = typeof payload.name === 'string' ? payload.name.trim().slice(0, 80) : '';
        const imported: ProjectRecord = {
          id: makeProjectId(),
          name: rawName || 'Imported Project',
          updatedAt: Date.now(),
          calcStates: validatedStates,
        };
        setStore((prev) => ({
          activeId: imported.id,
          projects: [...(prev.projects?.length ? prev.projects : [createDefaultProject()]), imported],
        }));
        return { ok: true, project: imported };
      } catch {
        return { ok: false, error: 'Failed to parse JSON' };
      }
    },
    [setStore],
  );

  const api = useMemo<ProjectApi>(
    () => ({
      projects,
      activeProject,
      activeProjectId,
      createProject,
      switchProject,
      renameProject,
      deleteProject,
      getCalcState,
      setCalcState,
      resetCalcState,
      exportProjectJson,
      importProjectJson,
    }),
    [
      projects,
      activeProject,
      activeProjectId,
      createProject,
      switchProject,
      renameProject,
      deleteProject,
      getCalcState,
      setCalcState,
      resetCalcState,
      exportProjectJson,
      importProjectJson,
    ],
  );

  return <ProjectContext.Provider value={api}>{children}</ProjectContext.Provider>;
}

export function useProjects(): ProjectApi {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProjects must be used within ProjectProvider');
  return ctx;
}
