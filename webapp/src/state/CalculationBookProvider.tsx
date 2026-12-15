import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useProjects } from './ProjectProvider';

export interface CalculationBookItem {
  label: string;
  value: string;
  tone?: string;
}

export interface CalculationBookEntry {
  id: string;
  projectId: string;
  calcId: string;
  title: string;
  titleEn?: string;
  categoryTitle: string;
  categoryTitleEn?: string;
  inputs: CalculationBookItem[];
  results: CalculationBookItem[];
  summary?: string;
  note: string;
  createdAt: string;
}

const STORAGE_KEY = 'pv-toolbox:calculation-book:v1';

export interface CalculationBookApi {
  entries: CalculationBookEntry[];
  allEntriesCount: number;
  addEntry: (entry: Omit<CalculationBookEntry, 'id' | 'projectId' | 'createdAt' | 'note'> & { note?: string }) => CalculationBookEntry;
  removeEntry: (id: string) => void;
  moveEntry: (id: string, direction: 'up' | 'down') => void;
  updateNote: (id: string, note: string) => void;
  clearProjectEntries: () => void;
}

const CalculationBookContext = createContext<CalculationBookApi | null>(null);

const MAX_ENTRIES_PER_PROJECT = 200;

function isValidBookItem(v: unknown): v is CalculationBookItem {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return typeof o.label === 'string' && typeof o.value === 'string' && o.label.length <= 200 && o.value.length <= 500;
}

function isValidBookEntry(v: unknown): v is CalculationBookEntry {
  if (!v || typeof v !== 'object') return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.projectId === 'string' &&
    typeof o.calcId === 'string' &&
    typeof o.title === 'string' &&
    typeof o.categoryTitle === 'string' &&
    typeof o.note === 'string' &&
    typeof o.createdAt === 'string' &&
    Array.isArray(o.inputs) &&
    Array.isArray(o.results) &&
    o.inputs.every(isValidBookItem) &&
    o.results.every(isValidBookItem) &&
    (o.titleEn === undefined || typeof o.titleEn === 'string') &&
    (o.categoryTitleEn === undefined || typeof o.categoryTitleEn === 'string') &&
    (o.summary === undefined || typeof o.summary === 'string')
  );
}

function isValidEntryList(v: unknown): v is CalculationBookEntry[] {
  return Array.isArray(v) && v.every(isValidBookEntry);
}

export function CalculationBookProvider({ children }: { children: React.ReactNode }) {
  const { activeProjectId } = useProjects();
  const [allEntries, setAllEntries] = useLocalStorage<CalculationBookEntry[]>(STORAGE_KEY, [], {
    validate: isValidEntryList,
  });

  const entries = useMemo(
    () => allEntries.filter((e) => e.projectId === activeProjectId),
    [allEntries, activeProjectId],
  );

  const addEntry = useCallback(
    (draft: Omit<CalculationBookEntry, 'id' | 'projectId' | 'createdAt' | 'note'> & { note?: string }) => {
      const entry: CalculationBookEntry = {
        ...draft,
        id: `cb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        projectId: activeProjectId,
        note: (draft.note ?? '').slice(0, 500),
        createdAt: new Date().toISOString(),
      };
      // 容量护栏：单项目条目上限 200 条，防止计算书无限增长撑满 localStorage 配额后静默丢数据
      setAllEntries((prev) => {
        const mine = prev.filter((e) => e.projectId === activeProjectId);
        const others = prev.filter((e) => e.projectId !== activeProjectId);
        const trimmed = mine.length >= MAX_ENTRIES_PER_PROJECT ? mine.slice(mine.length - MAX_ENTRIES_PER_PROJECT + 1) : mine;
        return [...others, ...trimmed, entry];
      });
      return entry;
    },
    [activeProjectId, setAllEntries],
  );

  const removeEntry = useCallback(
    (id: string) => {
      setAllEntries((prev) => prev.filter((e) => e.id !== id));
    },
    [setAllEntries],
  );

  const moveEntry = useCallback(
    (id: string, direction: 'up' | 'down') => {
      setAllEntries((prev) => {
        const projectItems = prev.filter((e) => e.projectId === activeProjectId);
        const idx = projectItems.findIndex((e) => e.id === id);
        if (idx === -1) return prev;
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= projectItems.length) return prev;
        const reordered = [...projectItems];
        [reordered[idx], reordered[swapIdx]] = [reordered[swapIdx], reordered[idx]];
        const others = prev.filter((e) => e.projectId !== activeProjectId);
        return [...others, ...reordered];
      });
    },
    [activeProjectId, setAllEntries],
  );

  const updateNote = useCallback(
    (id: string, note: string) => {
      setAllEntries((prev) => prev.map((e) => (e.id === id ? { ...e, note } : e)));
    },
    [setAllEntries],
  );

  const clearProjectEntries = useCallback(() => {
    setAllEntries((prev) => prev.filter((e) => e.projectId !== activeProjectId));
  }, [activeProjectId, setAllEntries]);

  useEffect(() => {
    const onDeleted = (ev: Event) => {
      const deletedId = (ev as CustomEvent<string>).detail;
      if (typeof deletedId === 'string') {
        setAllEntries((prev) => prev.filter((e) => e.projectId !== deletedId));
      }
    };
    const onImported = (ev: Event) => {
      const detail = (ev as CustomEvent<{ projectId?: string; entries?: unknown[] }>).detail;
      if (!detail || typeof detail.projectId !== 'string' || !Array.isArray(detail.entries)) return;
      const valid = detail.entries
        .filter(isValidBookEntry)
        .slice(-MAX_ENTRIES_PER_PROJECT)
        .map((e, idx) => ({
          ...e,
          id: `cb_${Date.now().toString(36)}_${idx}`,
          projectId: detail.projectId as string,
        }));
      if (valid.length > 0) {
        setAllEntries((prev) => [...prev, ...valid]);
      }
    };
    window.addEventListener('pv:project-deleted', onDeleted);
    window.addEventListener('pv:project-book-imported', onImported);
    return () => {
      window.removeEventListener('pv:project-deleted', onDeleted);
      window.removeEventListener('pv:project-book-imported', onImported);
    };
  }, [setAllEntries]);

  const api = useMemo<CalculationBookApi>(
    () => ({
      entries,
      allEntriesCount: entries.length,
      addEntry,
      removeEntry,
      moveEntry,
      updateNote,
      clearProjectEntries,
    }),
    [entries, addEntry, removeEntry, moveEntry, updateNote, clearProjectEntries],
  );

  return <CalculationBookContext.Provider value={api}>{children}</CalculationBookContext.Provider>;
}

export function useCalculationBook(): CalculationBookApi {
  const ctx = useContext(CalculationBookContext);
  if (!ctx) throw new Error('useCalculationBook must be used within CalculationBookProvider');
  return ctx;
}
