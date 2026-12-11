import { useEffect } from 'react';
import { useLocalStorage } from './useLocalStorage';
import { THEME_STORAGE_KEY, ThemeMode } from '../styles/theme';

interface WebViewWindow {
  chrome?: {
    webview?: {
      postMessage?: (message: unknown) => void;
    };
  };
}

/**
 * 深色/浅色模式管理：状态持久化到 localStorage，并通过给 <html> 设置 data-theme
 * 属性驱动 App.css 中的 CSS 变量整体切换 —— 同时通知原生桌面宿主（WebView2）同步标题栏外观。
 */
function isValidTheme(v: unknown): v is ThemeMode {
  return v === 'light' || v === 'dark';
}

export function useTheme() {
  const [theme, setTheme] = useLocalStorage<ThemeMode>(THEME_STORAGE_KEY, 'light', { validate: isValidTheme });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      (window as unknown as WebViewWindow).chrome?.webview?.postMessage?.({
        type: 'theme',
        value: theme,
      });
    } catch {
      // 非 WebView2 宿主环境静默忽略
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  return { theme, toggleTheme };
}
