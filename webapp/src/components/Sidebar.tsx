import React from 'react';
import { CategoryMeta } from '../types';
import { findCalc } from '../modules/registry';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { CategoryIcon, HomeIcon, StarIcon } from './Icons';

export default function Sidebar({
  categories,
  selected,
  onSelect,
  favorites,
  onToggleFavorite,
}: {
  categories: CategoryMeta[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  favorites: string[];
  onToggleFavorite: (id: string) => void;
}) {
  const { locale, t } = useLocale();
  const favoriteCalcs = favorites.map((id) => findCalc(id)).filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <aside className="sidebar" aria-label={t.navHome}>
      <button
        type="button"
        className={`sidebar-home-btn ${selected === null ? 'active' : ''}`}
        onClick={() => onSelect(null)}
      >
        <span className="sidebar-home-icon">
          <HomeIcon size={14} />
        </span>
        <span>{t.navHome}</span>
      </button>

      {favoriteCalcs.length > 0 ? (
        <div className="sidebar-group">
          <div className="sidebar-group-title">
            <span className="sidebar-group-icon sidebar-group-icon-fav">
              <StarIcon size={11} filled />
            </span>
            <span className="sidebar-group-name">{t.navFavorites}</span>
            <span className="sidebar-group-count">{favoriteCalcs.length}</span>
          </div>
          {favoriteCalcs.map((c) => (
            <div className="sidebar-item-row" key={c.id}>
              <button
                type="button"
                className={`sidebar-item ${selected === c.id ? 'active' : ''}`}
                onClick={() => onSelect(c.id)}
              >
                {localizedTitle(locale, c.title, c.titleEn)}
              </button>
              <button
                type="button"
                className="sidebar-star active"
                onClick={() => onToggleFavorite(c.id)}
                title={t.favoriteRemove}
                aria-label={t.favoriteRemove}
              >
                <span className="star-pop" key="fav-true">
                  <StarIcon size={12} filled />
                </span>
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {categories.map((cat, idx) => (
        <div className="sidebar-group" key={cat.id}>
          <div className="sidebar-group-title">
            <span className="sidebar-group-icon">
              <CategoryIcon categoryId={cat.id} size={12} />
            </span>
            <span className="sidebar-group-code">{String(idx + 1).padStart(2, '0')}</span>
            <span className="sidebar-group-name">{localizedTitle(locale, cat.title, cat.titleEn)}</span>
          </div>
          {cat.calcs.map((c) => {
            const fav = favorites.includes(c.id);
            return (
              <div className="sidebar-item-row" key={c.id}>
                <button
                  type="button"
                  className={`sidebar-item ${selected === c.id ? 'active' : ''}`}
                  onClick={() => onSelect(c.id)}
                >
                  {localizedTitle(locale, c.title, c.titleEn)}
                </button>
                <button
                  type="button"
                  className={`sidebar-star ${fav ? 'active' : ''}`}
                  onClick={() => onToggleFavorite(c.id)}
                  title={fav ? t.favoriteRemove : t.favoriteAdd}
                  aria-label={fav ? t.favoriteRemove : t.favoriteAdd}
                >
                  <span className="star-pop" key={String(fav)}>
                    <StarIcon size={12} filled={fav} />
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </aside>
  );
}
