import { CategoryMeta } from '../types';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { useSharedValues, defaultSharedValues } from '../state/sharedValues';
import { ArrowRightIcon, CategoryIcon, ClockIcon, SolarBrandIcon, StarIcon } from './Icons';

const STARTER_IDS = ['module-power', 'string-sizing', 'cable-drop', 'cashflow-irr'];

/**
 * 总览页 = 入口页：
 * 顶部 Hero 概览与核心计数指标，中间是「收藏 / 最近 / 常用起点」，
 * 下方以均衡的双栏分类卡片网格平铺 8 大工程类别与 56 个计算入口。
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
  const allCalcs = categories.flatMap((c) => c.calcs);
  const total = allCalcs.length;
  const totalShared = Object.keys(defaultSharedValues).length;
  const linkedCount = Object.values(values).filter((v) => v !== null && v !== undefined).length;
  const favoriteCalcs = allCalcs.filter((c) => favorites.includes(c.id));
  const recentCalcs = allCalcs.filter((c) => recents.includes(c.id));
  const starterCalcs = allCalcs.filter((c) => STARTER_IDS.includes(c.id));
  const showStarters = favoriteCalcs.length === 0 && recentCalcs.length === 0 && starterCalcs.length > 0;

  return (
    <div className="home-page">
      <header className="home-head">
        <div className="home-head-top">
          <div className="home-hero-copy">
            <span className="home-eyebrow">
              <SolarBrandIcon size={13} />
              <span>{t.homeBadge}</span>
            </span>
            <h1 className="home-title">{t.appTitle}</h1>
            <p className="home-lede">{t.homeIntro(categories.length, total)}</p>
          </div>
          <div className="home-metrics">
            <div className="home-metric-tile">
              <b>{String(categories.length).padStart(2, '0')}</b>
              <span>{t.statCategories}</span>
            </div>
            <div className="home-metric-tile">
              <b>{String(total).padStart(2, '0')}</b>
              <span>{t.statCalculators}</span>
            </div>
            <div className="home-metric-tile">
              <b>{favoriteCalcs.length}</b>
              <span>{t.statFavorites}</span>
            </div>
            <div className="home-metric-tile">
              <b>
                {linkedCount}/{totalShared}
              </b>
              <span>{t.statLinked}</span>
            </div>
          </div>
        </div>
      </header>

      {favoriteCalcs.length > 0 || recentCalcs.length > 0 || showStarters ? (
        <section className="home-quick-access">
          {favoriteCalcs.length > 0 ? (
            <div className="home-quick-group">
              <div className="home-section-title">
                <StarIcon size={13} filled className="home-section-icon-fav" />
                <span>{t.navFavorites}</span>
              </div>
              <div className="home-chip-row">
                {favoriteCalcs.map((c) => (
                  <button type="button" key={c.id} className="home-chip" onClick={() => onSelect(c.id)}>
                    <span className="home-chip-dot" />
                    <span className="home-chip-text">{localizedTitle(locale, c.title, c.titleEn)}</span>
                    <ArrowRightIcon size={12} className="home-cat-arrow" />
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
                {recentCalcs.map((c) => (
                  <button type="button" key={c.id} className="home-chip" onClick={() => onSelect(c.id)}>
                    <span className="home-chip-text">{localizedTitle(locale, c.title, c.titleEn)}</span>
                    <ArrowRightIcon size={12} className="home-cat-arrow" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {showStarters ? (
            <div className="home-quick-group">
              <div className="home-section-title">
                <ClockIcon size={13} className="home-section-icon-recent" />
                <span>{locale === 'en' ? 'Quick Starters' : '常用起点推荐'}</span>
              </div>
              <div className="home-chip-row">
                {starterCalcs.map((c) => (
                  <button type="button" key={c.id} className="home-chip" onClick={() => onSelect(c.id)}>
                    <span className="home-chip-dot home-chip-dot-blue" />
                    <span className="home-chip-text">{localizedTitle(locale, c.title, c.titleEn)}</span>
                    <ArrowRightIcon size={12} className="home-cat-arrow" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      <div className="home-index">
        {categories.map((cat, ci) => (
          <section className="home-cat" key={cat.id}>
            <div className="home-cat-row">
              <span className="home-cat-icon-badge">
                <CategoryIcon categoryId={cat.id} size={16} />
              </span>
              <div className="home-cat-head-text">
                <div className="home-cat-title-line">
                  <span className="home-cat-no">{String(ci + 1).padStart(2, '0')}</span>
                  <span className="home-cat-name">{localizedTitle(locale, cat.title, cat.titleEn)}</span>
                </div>
                <span className="home-cat-desc">
                  {locale === 'en' ? cat.descEn ?? cat.desc ?? '' : cat.desc ?? ''}
                </span>
              </div>
              <span className="home-cat-count">{cat.calcs.length}</span>
            </div>
            <div className="home-cat-list">
              {cat.calcs.map((c) => (
                <button type="button" key={c.id} className="home-cat-link" onClick={() => onSelect(c.id)}>
                  <span className="home-calc-link-text">{localizedTitle(locale, c.title, c.titleEn)}</span>
                  <ArrowRightIcon size={12} className="home-cat-arrow" />
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
      <footer className="home-footer">{t.footerNotice}</footer>
    </div>
  );
}
