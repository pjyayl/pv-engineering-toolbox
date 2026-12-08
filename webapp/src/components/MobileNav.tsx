import React from 'react';
import { CategoryMeta } from '../types';
import { findCalc } from '../modules/registry';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';

export default function MobileNav({
  categories,
  selected,
  onSelect,
  favorites,
}: {
  categories: CategoryMeta[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  favorites: string[];
}) {
  const { locale, t } = useLocale();
  const favoriteCalcs = favorites.map((id) => findCalc(id)).filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <div className="mobile-nav">
      <select
        className="mobile-nav-select"
        value={selected ?? '__home__'}
        onChange={(e) => onSelect(e.target.value === '__home__' ? null : e.target.value)}
        aria-label={t.navHome}
      >
        <option value="__home__">{t.navHome}</option>
        {favoriteCalcs.length > 0 ? (
          <optgroup label={t.navFavorites}>
            {favoriteCalcs.map((c) => (
              <option key={c.id} value={c.id}>
                {localizedTitle(locale, c.title, c.titleEn)}
              </option>
            ))}
          </optgroup>
        ) : null}
        {categories.map((cat) => (
          <optgroup label={localizedTitle(locale, cat.title, cat.titleEn)} key={cat.id}>
            {cat.calcs.map((c) => (
              <option key={c.id} value={c.id}>
                {localizedTitle(locale, c.title, c.titleEn)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
