import React, { useEffect, useMemo, useRef, useState } from 'react';
import { searchCalcs } from '../modules/registry';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { CloseCircleIcon, SearchIcon } from './Icons';

/** 顶部 Spotlight 风格全局搜索框：按标题 / 分类 / 关键词匹配，支持 / 与 ⌘K/Ctrl+K 快捷键、键盘上下选择 */
export default function SearchBox({ onSelect }: { onSelect: (id: string) => void }) {
  const { locale, t } = useLocale();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchCalcs(query), [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const item = listRef.current.children[activeIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleShortcut(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === '/' && !isEditing) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleShortcut);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleShortcut);
    };
  }, []);

  const handleSelect = (id: string) => {
    onSelect(id);
    setQuery('');
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      (e.target as HTMLInputElement).blur();
    } else if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault();
      const target = results[activeIndex] ?? results[0];
      if (target) handleSelect(target.id);
    }
  };

  return (
    <div className="search-box" ref={containerRef}>
      <SearchIcon size={14} className="search-icon" />
      <input
        ref={inputRef}
        type="text"
        placeholder={t.searchPlaceholder}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        className="search-input"
        aria-label={t.searchPlaceholder}
      />
      {query ? (
        <button
          type="button"
          className="search-clear-btn"
          onClick={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          aria-label={t.searchClear}
          title={t.searchClear}
        >
          <CloseCircleIcon size={14} />
        </button>
      ) : (
        <kbd className="search-kbd" aria-hidden="true">
          {t.searchShortcut}
        </kbd>
      )}
      {open && query.trim() ? (
        <div className="search-results" role="listbox" ref={listRef}>
          {results.length === 0 ? (
            <div className="search-empty">{t.searchEmpty}</div>
          ) : (
            results.map((r, idx) => (
              <button
                type="button"
                key={r.id}
                role="option"
                aria-selected={idx === activeIndex}
                className={`search-result-item ${idx === activeIndex ? 'active' : ''}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(r.id)}
              >
                <span className="search-result-title">{localizedTitle(locale, r.title, r.titleEn)}</span>
                <span className="search-result-category">{localizedTitle(locale, r.categoryTitle, r.categoryTitleEn)}</span>
              </button>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}
