import React, { useRef, useState } from 'react';
import { useLocale } from '../i18n/LocaleContext';
import { useToast } from '../hooks/useToast';
import { useProjects } from '../state/ProjectProvider';
import { CopyIcon, CheckIcon, ResetIcon } from './Icons';

export interface CalcKpiItem {
  label: string;
  value: string;
  unit?: string;
  tone?: 'default' | 'good' | 'warn' | 'bad';
}

export function extractResultRowText(row: Element): string {
  const inner = row.querySelector('.result-value-inner');
  if (!inner) return '';
  const unitEl = inner.querySelector('.result-unit');
  if (!unitEl) return inner.textContent?.trim() ?? '';
  const clone = inner.cloneNode(true) as Element;
  clone.querySelectorAll('.result-unit').forEach((u) => u.remove());
  const val = clone.textContent?.trim() ?? '';
  const unit = unitEl.textContent?.trim() ?? '';
  return unit ? `${val} ${unit}` : val;
}

function legacyCopyText(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.className = 'sr-only-copy-area';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const CalcPage: React.FC<{
  title: string;
  description: string;
  children: React.ReactNode;
  note?: string;
}> = ({ title, description, children, note }) => {
  const { t } = useLocale();
  const { activeProject } = useProjects();
  return (
    <article className="calc-page">
      <header className="calc-page-header">
        <h1 className="calc-page-title">{title}</h1>
        <p className="calc-page-desc">{description}</p>
      </header>
      <div className="calc-page-panel">{children}</div>
      {note ? <p className="calc-page-note">{note}</p> : null}
      {/* 仅在打印/导出PDF时显示的免责声明、项目名与时间戳，屏幕上不可见，见 App.css 的 @media print */}
      <p className="print-only print-disclaimer">{t.printDisclaimer(new Date().toLocaleString(), activeProject.name)}</p>
    </article>
  );
};

export const CalcGrid: React.FC<{
  inputs: React.ReactNode;
  results: React.ReactNode;
  onReset?: () => void;
  kpis?: CalcKpiItem[];
}> = ({ inputs, results, onReset, kpis }) => {
  const { t } = useLocale();
  const { showToast } = useToast();
  const resultsRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const el = resultsRef.current;
    if (!el) return;

    const lines: string[] = [];

    el.querySelectorAll('.result-row').forEach((row) => {
      const label = row.querySelector('.result-label')?.textContent?.trim() ?? '';
      const val = extractResultRowText(row);
      if (label || val) lines.push(`${label}: ${val}`);
    });

    el.querySelectorAll('.degradation-table-row').forEach((row) => {
      const year = row.querySelector('.degradation-year')?.textContent?.trim() ?? '';
      const power = row.querySelector('.degradation-power')?.textContent?.trim() ?? '';
      const ratio = row.querySelector('.degradation-ratio')?.textContent?.trim() ?? '';
      if (year || power) lines.push(`${year}: ${power}${ratio ? ` (${ratio})` : ''}`);
    });

    el.querySelectorAll('.calc-subtable tr').forEach((tr) => {
      const cells = Array.from(tr.querySelectorAll('th, td'))
        .map((c) => c.textContent?.trim() ?? '')
        .filter(Boolean);
      if (cells.length > 0) lines.push(cells.join(' | '));
    });

    el.querySelectorAll('.calc-subtable-row').forEach((row) => {
      const cells = Array.from(row.children)
        .map((c) => c.textContent?.trim() ?? '')
        .filter(Boolean);
      if (cells.length > 0) lines.push(cells.join(' | '));
    });

    const text = lines.join('\n');
    if (!text) return;

    const markSuccess = () => {
      setCopied(true);
      showToast(t.copiedToast, 'good');
      window.setTimeout(() => setCopied(false), 1600);
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(markSuccess)
        .catch(() => {
          if (legacyCopyText(text)) markSuccess();
          else showToast(t.copyFailedToast, 'warn');
        });
    } else if (legacyCopyText(text)) {
      markSuccess();
    } else {
      showToast(t.copyFailedToast, 'warn');
    }
  };

  const handleReset = () => {
    if (!onReset) return;
    onReset();
    showToast(t.resetDoneToast, 'default');
  };

  return (
    <div className="calc-grid">
      <section className="inputs-col">
        <div className="calc-col-header">
          <span className="calc-col-index">01</span>
          <span className="calc-col-title">{t.inputsSection}</span>
          {onReset ? (
            <button type="button" className="reset-inputs-btn" onClick={handleReset} title={t.resetInputs}>
              <ResetIcon size={12} />
              <span>{t.resetInputs}</span>
            </button>
          ) : null}
        </div>
        <div className="calc-col-body">{inputs}</div>
      </section>
      <section className="results-col" ref={resultsRef}>
        <div className="calc-col-header">
          <span className="calc-col-index">02</span>
          <span className="calc-col-title">{t.resultsSection}</span>
          <button
            type="button"
            className={`copy-results-btn ${copied ? 'copied' : ''}`}
            onClick={handleCopy}
            title={t.copyResults}
          >
            {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
            <span>{copied ? t.copiedResults : t.copyResults}</span>
          </button>
        </div>
        {kpis && kpis.length > 0 ? (
          <div className="calc-kpi-grid">
            {kpis.map((kpi, idx) => {
              const isEmpty = kpi.value === '—' || kpi.value === '-';
              return (
                <div
                  className={`calc-kpi-card calc-kpi-card-${kpi.tone ?? 'default'}${isEmpty ? ' calc-kpi-card-empty' : ''}`}
                  key={`${kpi.label}-${idx}`}
                >
                  <span className="calc-kpi-label">{kpi.label}</span>
                  <span className="calc-kpi-value">
                    {kpi.value}
                    {kpi.unit ? <span className="calc-kpi-unit">{kpi.unit}</span> : null}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
        <div className="calc-col-body">{results}</div>
      </section>
    </div>
  );
};

export const ResultRow: React.FC<{
  label: string;
  value: string;
  unit?: string;
  tone?: 'default' | 'good' | 'bad' | 'warn';
}> = ({ label, value, unit, tone = 'default' }) => (
  <div className={`result-row result-row-${tone}`}>
    <span className="result-label">{label}</span>
    <span className={`result-value result-value-${tone}`}>
      {/* key={value}：数值变化时重新挂载这个 span，触发 CSS 入场动画，提示“结果已更新” */}
      <span className="result-value-inner" key={value}>
        {value}
        {unit ? <span className="result-unit">{unit}</span> : null}
      </span>
    </span>
  </div>
);

export const ResultMessage: React.FC<{ tone: 'good' | 'bad' | 'warn'; children: React.ReactNode }> = ({
  tone,
  children,
}) => <div className={`result-message result-message-${tone}`}>{children}</div>;
