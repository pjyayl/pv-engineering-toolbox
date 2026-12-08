import React from 'react';
import { useLocale } from '../i18n/LocaleContext';

/** 中/英双语分段控制器：macOS 风格 segmented pill，点击非当前语言项切换 zh ⇄ en */
export default function LanguageToggle() {
  const { locale, t, toggleLocale } = useLocale();

  const selectLocale = (target: 'zh' | 'en') => {
    if (locale !== target) toggleLocale();
  };

  return (
    <div className="segmented-control language-toggle-group" role="group" aria-label={t.languageToggleTitle}>
      <button
        type="button"
        className={`segmented-item ${locale === 'zh' ? 'active' : ''}`}
        onClick={() => selectLocale('zh')}
        aria-pressed={locale === 'zh'}
        title={locale === 'en' ? t.languageToggleTitle : undefined}
      >
        {t.langZhLabel}
      </button>
      <button
        type="button"
        className={`segmented-item ${locale === 'en' ? 'active' : ''}`}
        onClick={() => selectLocale('en')}
        aria-pressed={locale === 'en'}
        title={locale === 'zh' ? t.languageToggleTitle : undefined}
      >
        {t.langEnLabel}
      </button>
    </div>
  );
}
