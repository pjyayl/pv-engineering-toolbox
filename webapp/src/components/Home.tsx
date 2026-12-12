import { CategoryMeta } from '../types';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { useSharedValues, defaultSharedValues } from '../state/sharedValues';
import { ArrowRightIcon, ClockIcon, StarIcon } from './Icons';

/**
 * 总览页 = 入口页：
 * 顶部一行说明与统计，下面是「收藏 / 最近」，再往下是 8 个分类的可展开目录。
 * 不再逐条罗列 56 个计算器（与左侧导航重复），默认折叠，点分类名展开。
 */
export default function Home({
  categories,
  onSelect,
  favorites,
  recents,
}: {
  categories: CategoryMeta[];
  onSelect: (id: string) => void;
  favorites: string[];
  recents: string[];
}) {
  const { locale, t } = useLocale();
  const { values } = useSharedValues();
  const total = categories.reduce((sum, c) => sum + c.calcs.length, 0);
  const totalShared = Object.keys(defaultSharedValues).length;
  const linkedCount = Object.values(values).filter((v) => v !== null && v !== undefined).length;
  const favoriteCalcs = categories.flatMap((c) => c.calcs).filter((c) => favorites.includes(c.id));
  const recentCalcs = categories.flatMap((c) => c.calcs).filter((c) => recents.includes(c.id));

  return (
    <div className="home-page">
      <header className="home-head">
        <h1 className="home-title">{t.appTitle}</h1>
        <p className="home-lede">{t.homeIntro(categories.length, total)}</p>
        <div className="home-metrics">
          <span>
            <b>{String(categories.length).padStart(2, '0')}</b>
            {t.statCategories}
          </span>
          <span>
            <b>{String(total).padStart(2, '0')}</b>
            {t.statCalculators}
          </span>
          <span>
            <b>{favoriteCalcs.length}</b>
            {t.statFavorites}
          </span>
          <span>
            <b>
              {linkedCount}/{totalShared}
            </b>
            {t.statLinked}
          </span>
        </div>
      </header>

      {favoriteCalcs.length > 0 || recentCalcs.length > 0 ? (
        <section className="home-quick-access">
          {favoriteCalcs.length > 0 ? (
            <div className="home-quick-group">
              <div className="home-section-title">
                <StarIcon size={12} filled className="home-section-icon-fav" />
                <span>{t.navFavorites}</span>
              </div>
              <div className="home-chip-row">
                {favoriteCalcs.map((c) => (
                  <button type="button" key={c.id} className="home-chip" onClick={() => onSelect(c.id)}>
                    <span className="home-chip-dot" />
                    <span className="home-chip-text">{localizedTitle(locale, c.title, c.titleEn)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {recentCalcs.length > 0 ? (
            <div className="home-quick-group">
              <div className="home-section-title">
                <ClockIcon size={12} className="home-section-icon-recent" />
                <span>{t.navRecents}</span>
              </div>
              <div className="home-chip-row">
                {recentCalcs.map((c) => (
                  <button type="button" key={c.id} className="home-chip" onClick={() => onSelect(c.id)}>
                    <span className="home-chip-text">{localizedTitle(locale, c.title, c.titleEn)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="home-index">
        {categories.map((cat, ci) => (
          <details className="home-cat" key={cat.id} open={ci === 0}>
            <summary className="home-cat-row">
              <span className="home-cat-no">{String(ci + 1).padStart(2, '0')}</span>
              <span className="home-cat-name">{localizedTitle(locale, cat.title, cat.titleEn)}</span>
              <span className="home-cat-desc">
                {locale === 'en' ? cat.descEn ?? cat.desc ?? '' : cat.desc ?? ''}
              </span>
              <span className="home-cat-count">{cat.calcs.length}</span>
            </summary>
            <div className="home-cat-list">
              {cat.calcs.map((c) => (
                <button type="button" key={c.id} className="home-cat-link" onClick={() => onSelect(c.id)}>
                  <span className="home-calc-link-text">{localizedTitle(locale, c.title, c.titleEn)}</span>
                  <ArrowRightIcon size={12} className="home-cat-arrow" />
                </button>
              ))}
            </div>
          </details>
        ))}
      </div>
      <footer className="home-footer">{t.footerNotice}</footer>
    </div>
  );
}
