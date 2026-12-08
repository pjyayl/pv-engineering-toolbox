import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CheckIcon, AlertTriangleIcon } from '../components/Icons';

export type ToastTone = 'default' | 'good' | 'warn' | 'bad';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastApi {
  showToast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastApi>({
  showToast: () => {},
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);

  const showToast = useCallback((message: string, tone: ToastTone = 'default') => {
    const id = nextIdRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 2400);
  }, []);

  const api = useMemo(() => ({ showToast }), [showToast]);

  const stack =
    toasts.length > 0
      ? React.createElement(
          'div',
          { className: 'toast-stack', role: 'status', 'aria-live': 'polite' },
          toasts.map((item) =>
            React.createElement(
              'div',
              { key: item.id, className: `toast-pill toast-pill-${item.tone}` },
              item.tone === 'good' ? React.createElement(CheckIcon, { size: 13 }) : null,
              item.tone === 'warn' || item.tone === 'bad'
                ? React.createElement(AlertTriangleIcon, { size: 13 })
                : null,
              React.createElement('span', null, item.message),
            ),
          ),
        )
      : null;

  return React.createElement(ToastContext.Provider, { value: api }, children, stack);
}

export function useToast(): ToastApi {
  return useContext(ToastContext);
}
