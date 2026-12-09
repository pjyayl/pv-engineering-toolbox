import React from 'react';
import { useLocale } from '../i18n/LocaleContext';

const COPY = {
  zh: {
    title: '此计算器渲染失败',
    desc: '页面已阻止白屏：刷新或切换到其他计算器可继续使用。若该计算器的已存参数来自导入的异常文件，可在「项目工作区」中重置该工具的参数。',
    retry: '重新加载页面',
  },
  en: {
    title: 'This calculator failed to render',
    desc: 'The white screen was blocked: reload or switch to another calculator. If the saved inputs came from a malformed imported file, reset this tool inside Project Workspaces.',
    retry: 'Reload page',
  },
};

/**
 * 计算器渲染兜底：任一模块抛错时只降级该区域，不让整页白屏（无 error boundary 是 PV-11 的放大器）。
 */
export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    // 保留控制台堆栈，便于定位是哪个计算器的哪个字段
    console.error('[calc-error-boundary]', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return <ErrorFallback onRetry={() => window.location.reload()} />;
  }
}

function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const { locale } = useLocale();
  const copy = COPY[locale];
  return (
    <div className="result-message result-message-bad" role="alert">
      <strong>{copy.title}</strong>
      <div style={{ marginTop: 6 }}>{copy.desc}</div>
      <button type="button" className="preset-btn" style={{ marginTop: 10 }} onClick={onRetry}>
        {copy.retry}
      </button>
    </div>
  );
}
