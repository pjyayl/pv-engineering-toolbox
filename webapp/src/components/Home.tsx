import React from 'react';
import { CategoryMeta } from '../types';
import { findCalc } from '../modules/registry';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { useSharedValues, defaultSharedValues } from '../state/sharedValues';
import { ArrowRightIcon, CategoryIcon, ClockIcon, StarIcon } from './Icons';

export default function Home({
  categories,
  onSelect,
  favorites,
  recents,
  isFavorite,
  onToggleFavorite,
}: {
  categories: CategoryMeta[];
  onSelect: (id: string) => void;
  favorites: string[];
  recents: string[];
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
}) {
  const { locale, t } = useLocale();
  const { values } = useSharedValues();
  const total = categories.reduce((sum, c) => sum + c.calcs.length, 0);
  const totalShared = Object.keys(defaultSharedValues).length;
  const linkedCount = Object.values(values).filter((v) => v !== null && v !== undefined).length;
  const favoriteCalcs = favorites.map((id) => findCalc(id)).filter((c): c is NonNullable<typeof c> => !!c);
  const recentCalcs = recents.map((id) => findCalc(id)).filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="home-hero-main">
          <div className="home-hero-eyebrow">
            <span className="home-hero-dot" aria-hidden="true" />
            <span>{t.homeBadge}</span>
          </div>
          <h1 className="home-hero-title">{t.appTitle}</h1>
          <p className="home-hero-desc">{t.homeIntro(categories.length, total)}</p>
        </div>
        <div className="home-stats">
          <div className="home-stat-cell">
            <span className="home-stat-val">{String(categories.length).padStart(2, '0')}</span>
            <span className="home-stat-label">{t.statCategories}</span>
          </div>
          <div className="home-stat-cell">
            <span className="home-stat-val">{total}</span>
            <span className="home-stat-label">{t.statCalculators}</span>
          </div>
          <div className="home-stat-cell">
            <span className="home-stat-val">{favoriteCalcs.length}</span>
            <span className="home-stat-label">{t.statFavorites}</span>
          </div>
          <div className="home-stat-cell">
            <span className="home-stat-val">{linkedCount}/{totalShared}</span>
            <span className="home-stat-label">{t.statLinked}</span>
          </div>
        </div>
      </section>

      {favoriteCalcs.length > 0 || recentCalcs.length > 0 ? (
        <section className="home-quick-access">
          {favoriteCalcs.length > 0 ? (
            <div className="home-quick-group">
              <div className="home-section-title">
                <StarIcon size={13} filled className="home-section-icon-fav" />
                <span>{t.navFavorites}</span>
              </div>
              <div className="home-chip-row">
                {favoriteCalcs.map((c, i) => (
                  <button
                    type="button"
                    key={c.id}
                    className="home-chip"
                    style={{ '--i': i } as React.CSSProperties}
                    onClick={() => onSelect(c.id)}
                  >
                    <span className="home-chip-dot" />
                    <span>{localizedTitle(locale, c.title, c.titleEn)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {recentCalcs.length > 0 ? (
            <div className="home-quick-group">
              <div className="home-section-title">
                <ClockIcon size={13} className="home-section-icon-recent" />
                <span>{t.navRecents}</span>
              </div>
              <div className="home-chip-row">
                {recentCalcs.map((c, i) => (
                  <button
                    type="button"
                    key={c.id}
                    className="home-chip"
                    style={{ '--i': i } as React.CSSProperties}
                    onClick={() => onSelect(c.id)}
                  >
                    <span>{localizedTitle(locale, c.title, c.titleEn)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="home-grid">
        {categories.map((cat, ci) => (
          <section className="home-card" style={{ '--i': ci } as React.CSSProperties} key={cat.id}>
            <div className="home-card-header">
              <span className="home-card-icon">
                <CategoryIcon categoryId={cat.id} size={15} />
              </span>
              <div className="home-card-title-wrap">
                <span className="home-card-code">CAT {String(ci + 1).padStart(2, '0')}</span>
                <h3>{localizedTitle(locale, cat.title, cat.titleEn)}</h3>
              </div>
              <span className="home-card-count">{cat.calcs.length}</span>
            </div>
            <div className="home-card-list">
              {cat.calcs.map((c) => {
                const fav = isFavorite(c.id);
                return (
                  <div className="home-calc-row" key={c.id}>
                    <button type="button" className="home-calc-link" onClick={() => onSelect(c.id)}>
                      <span className="home-calc-link-text">{localizedTitle(locale, c.title, c.titleEn)}</span>
                      <ArrowRightIcon size={13} className="home-calc-arrow" />
                    </button>
                    <button
                      type="button"
                      className={`sidebar-star ${fav ? 'active' : ''}`}
                      onClick={() => onToggleFavorite(c.id)}
                      title={fav ? t.favoriteRemove : t.favoriteAdd}
                      aria-label={fav ? t.favoriteRemove : t.favoriteAdd}
                    >
                      <span className="star-pop" key={String(fav)}>
                        <StarIcon size={13} filled={fav} />
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <footer className="home-footer">{t.footerNotice}</footer>
    </div>
  );
}
