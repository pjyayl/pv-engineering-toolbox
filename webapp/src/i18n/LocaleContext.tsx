import React, { createContext, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { translations, Locale, TranslationDict } from './translations';

const LOCALE_STORAGE_KEY = 'pv-toolbox:locale';

interface LocaleApi {
  locale: Locale;
  t: TranslationDict;
  toggleLocale: () => void;
}

const LocaleContext = createContext<LocaleApi | null>(null);

function isValidLocale(v: unknown): v is Locale {
  return v === 'zh' || v === 'en';
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [rawLocale, setLocale] = useLocalStorage<Locale>(LOCALE_STORAGE_KEY, 'zh', { validate: isValidLocale });
  // 双保险：即便校验失效也回落 'zh'，避免 translations[undefined] 导致整站文案崩溃
  const locale: Locale = isValidLocale(rawLocale) ? rawLocale : 'zh';

  const api = useMemo<LocaleApi>(
    () => ({
      locale,
      t: translations[locale] ?? translations.zh,
      toggleLocale: () => setLocale((prev) => (prev === 'zh' ? 'en' : 'zh')),
    }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={api}>{children}</LocaleContext.Provider>;
}

/** 读取当前语言、对应字典 t、以及切换函数。必须在 <LocaleProvider> 内使用 */
export function useLocale(): LocaleApi {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within LocaleProvider');
  return ctx;
}

/** 按当前语言选择标题：中文环境下优先用 title，英文环境下优先用 titleEn（未提供则回退中文） */
export function localizedTitle(locale: Locale, title: string, titleEn?: string): string {
  if (locale === 'en' && titleEn) return titleEn;
  return title;
}
