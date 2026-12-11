import { useCallback } from 'react';
import { useLocalStorage } from './useLocalStorage';

const FAVORITES_KEY = 'pv-toolbox:favorites';
const RECENTS_KEY = 'pv-toolbox:recents';
const MAX_RECENTS = 8;

function isValidIdList(v: unknown): v is string[] {
  return Array.isArray(v) && v.every((x) => typeof x === 'string' && x.length > 0 && x.length <= 64);
}

/** 收藏 + 最近使用管理：两者都只存 calc id 列表，标题/分类信息通过 registry.findCalc 回填 */
export function useFavorites() {
  const [favorites, setFavorites] = useLocalStorage<string[]>(FAVORITES_KEY, [], { validate: isValidIdList });
  const [recents, setRecents] = useLocalStorage<string[]>(RECENTS_KEY, [], { validate: isValidIdList });

  const isFavorite = useCallback((id: string) => favorites.includes(id), [favorites]);

  const toggleFavorite = useCallback(
    (id: string) => {
      setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    },
    [setFavorites],
  );

  /** 打开一个计算器时调用：把它顶到最近使用列表最前面，去重，最多保留 MAX_RECENTS 条 */
  const pushRecent = useCallback(
    (id: string) => {
      setRecents((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, MAX_RECENTS));
    },
    [setRecents],
  );

  return { favorites, isFavorite, toggleFavorite, recents, pushRecent };
}
