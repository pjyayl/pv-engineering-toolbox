import { useEffect, useRef, useState } from 'react';
import { CategoryMeta } from '../types';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { ArrowRightIcon, CategoryIcon, HomeIcon, StarIcon } from './Icons';

/**
 * 左侧导航：8 个分类可折叠，默认只展开「当前计算器所在分类」，
 * 避免 56 条平铺需要滚动 2 屏。收藏组常驻展开。
 */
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

  const activeCatId = selected
    ? categories.find((cat) => cat.calcs.some((c) => c.id === selected))?.id ?? null
    : null;

  // 展开集合：初始为当前选中项所在分类；用户点击标题可展开/收起
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(activeCatId ? [activeCatId] : []));

  // 切到别的计算器时，自动展开它所属分类（不收起用户手动展开的其他分类）
  useEffect(() => {
    if (!activeCatId) return;
    setOpenIds((prev) => (prev.has(activeCatId) ? prev : new Set(prev).add(activeCatId)));
  }, [activeCatId]);

  // 回到总览时全部收起：总览页只需要看到 8 个分类，不必滚动两屏
  useEffect(() => {
    if (selected === null) setOpenIds(new Set());
  }, [selected]);

  const activeItemRef = useRef<HTMLButtonElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (selected === null) {
      navRef.current?.scrollTo({ top: 0 });
      return;
    }
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);

  const toggleGroup = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const favoriteCalcs = favorites
    .map((id) => categories.flatMap((c) => c.calcs).find((c) => c.id === id))
    .filter((c): c is NonNullable<typeof c> => !!c);

  return (
    <aside className="sidebar" aria-label={t.navHome} ref={navRef}>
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
          <div className="sidebar-group-items">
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
        </div>
      ) : null}

      {categories.map((cat, idx) => {
        const open = openIds.has(cat.id);
        return (
          <div className="sidebar-group" key={cat.id}>
            <button
              type="button"
              className="sidebar-group-title"
              onClick={() => toggleGroup(cat.id)}
              aria-expanded={open}
            >
              <span className="sidebar-group-icon">
                <CategoryIcon categoryId={cat.id} size={12} />
              </span>
              <span className="sidebar-group-code">{String(idx + 1).padStart(2, '0')}</span>
              <span className="sidebar-group-name">{localizedTitle(locale, cat.title, cat.titleEn)}</span>
              <span className="sidebar-group-count">{cat.calcs.length}</span>
              <ArrowRightIcon size={11} className={`sidebar-group-chevron ${open ? 'open' : ''}`} />
            </button>
            {open ? (
              <div className="sidebar-group-items">
                {cat.calcs.map((c) => {
                  const fav = favorites.includes(c.id);
                  const isActive = selected === c.id;
                  return (
                    <div className="sidebar-item-row" key={c.id}>
                      <button
                        type="button"
                        ref={isActive ? activeItemRef : undefined}
                        className={`sidebar-item ${isActive ? 'active' : ''}`}
                        onClick={() => onSelect(c.id)}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        {localizedTitle(locale, c.title, c.titleEn)}
                      </button>
                      <button
                        type="button"
                        className={`sidebar-star ${fav ? 'active' : ''}`}
                        onClick={() => onToggleFavorite(c.id)}
                        title={fav ? t.favoriteRemove : t.favoriteAdd}
                        aria-label={fav ? t.favoriteRemove : t.favoriteAdd}
                        tabIndex={-1}
                      >
                        <span className="star-pop" key={String(fav)}>
                          <StarIcon size={12} filled={fav} />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        );
      })}
    </aside>
  );
}
