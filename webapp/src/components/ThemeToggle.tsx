import React from 'react';
import { ThemeMode } from '../styles/theme';
import { useLocale } from '../i18n/LocaleContext';
import { MoonIcon, SunIcon } from './Icons';

/** 深色/浅色模式分段控制器：macOS 风格 segmented pill，状态由上层 useTheme 管理 */
export default function ThemeToggle({ theme, onToggle }: { theme: ThemeMode; onToggle: () => void }) {
  const { t } = useLocale();

  const selectTheme = (target: ThemeMode) => {
    if (theme !== target) onToggle();
  };

  return (
    <div
      className="segmented-control theme-toggle-group"
      role="group"
      aria-label={theme === 'light' ? t.themeToggleToDark : t.themeToggleToLight}
    >
      <button
        type="button"
        className={`segmented-item segmented-icon-item ${theme === 'light' ? 'active' : ''}`}
        onClick={() => selectTheme('light')}
        aria-pressed={theme === 'light'}
        title={t.themeLight}
        aria-label={t.themeToggleToLight}
      >
        <SunIcon size={14} />
      </button>
      <button
        type="button"
        className={`segmented-item segmented-icon-item ${theme === 'dark' ? 'active' : ''}`}
        onClick={() => selectTheme('dark')}
        aria-pressed={theme === 'dark'}
        title={t.themeDark}
        aria-label={t.themeToggleToDark}
      >
        <MoonIcon size={14} />
      </button>
    </div>
  );
}
