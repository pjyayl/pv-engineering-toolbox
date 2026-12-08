// 主题色票：所有取值均指向 CSS 自定义属性（见 App.css 中 :root / [data-theme='dark']）。
// 这样组件代码只需要 import colors 使用 colors.xxx，不需要关心当前是浅色还是深色主题，
// 深色模式切换只需要在根节点上设置 data-theme 属性即可全局生效。
export const colors = {
  bg: 'var(--pv-bg)',
  panel: 'var(--pv-panel)',
  border: 'var(--pv-border)',
  borderStrong: 'var(--pv-border-strong)',
  text: 'var(--pv-text)',
  textMuted: 'var(--pv-text-muted)',
  primary: 'var(--pv-primary)',
  primaryDark: 'var(--pv-primary-dark)',
  primaryTint: 'var(--pv-primary-tint)',
  solar: 'var(--pv-solar)',
  solarTint: 'var(--pv-solar-tint)',
  amberBg: 'var(--pv-amber-bg)',
  amberText: 'var(--pv-amber-text)',
  greenBg: 'var(--pv-green-bg)',
  greenText: 'var(--pv-green-text)',
  redBg: 'var(--pv-red-bg)',
  redText: 'var(--pv-red-text)',
};

export const fonts = {
  sans:
    '-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Arial, sans-serif',
  mono:
    '"SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, "Cascadia Mono", Consolas, monospace',
};

export type ThemeMode = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'pv-toolbox:theme';
