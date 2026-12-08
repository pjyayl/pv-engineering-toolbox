import React, { createContext, useCallback, useContext, useMemo } from 'react';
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

export function CalculationBookProvider({ children }: { children: React.ReactNode }) {
  const { activeProjectId } = useProjects();
  const [allEntries, setAllEntries] = useLocalStorage<CalculationBookEntry[]>(STORAGE_KEY, []);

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
        note: draft.note ?? '',
        createdAt: new Date().toISOString(),
      };
      setAllEntries((prev) => [...prev, entry]);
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
