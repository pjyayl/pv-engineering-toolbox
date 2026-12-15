import { useState } from 'react';
import { FlatCalc } from '../modules/registry';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { useCalculationBook, CalculationBookItem } from '../state/CalculationBookProvider';
import { formulaSpecs } from '../modules/formulaSpecs';
import { useToast } from '../hooks/useToast';
import FormulaModal from './FormulaModal';
import { extractResultRowText } from './CalcPanel';
import { ArrowLeftIcon, BookOpenIcon, FormulaIcon, PrintIcon, StarIcon } from './Icons';

function snapshotActiveCalc(modeFallback: string): {
  inputs: CalculationBookItem[];
  results: CalculationBookItem[];
  summary?: string;
} {
  const root = document.querySelector('.calc-page');
  if (!root) return { inputs: [], results: [] };

  const inputs: CalculationBookItem[] = [];

  root.querySelectorAll('.inputs-col .segmented-control').forEach((seg) => {
    const activeBtn = seg.querySelector('.segmented-btn.active, .segmented-item.active');
    const val = activeBtn?.textContent?.trim() ?? '';
    if (!val) return;
    let label = seg.getAttribute('data-label')?.trim() ?? '';
    if (!label) {
      let prev: Element | null = seg.previousElementSibling;
      while (prev) {
        if (prev.classList.contains('calc-group-label')) {
          label = prev.textContent?.trim() ?? '';
          break;
        }
        if (prev.classList.contains('field') || prev.classList.contains('segmented-control')) break;
        prev = prev.previousElementSibling;
      }
    }
    inputs.push({ label: label || modeFallback, value: val });
  });

  root.querySelectorAll('.inputs-col .field').forEach((field) => {
    const label = field.querySelector('.field-label span:first-child')?.textContent?.trim() ?? '';
    const select = field.querySelector('select') as HTMLSelectElement | null;
    const input = field.querySelector('input') as HTMLInputElement | null;
    const unit = field.querySelector('.field-unit-tag')?.textContent?.trim() ?? '';
    let value = '';
    if (select) {
      value = select.options[select.selectedIndex]?.text ?? select.value;
    } else if (input) {
      value = `${input.value}${unit ? ` ${unit}` : ''}`;
    }
    if (label && value.trim()) inputs.push({ label, value: value.trim() });
  });

  const results: CalculationBookItem[] = [];
  root.querySelectorAll('.results-col .result-row').forEach((row) => {
    const label = row.querySelector('.result-label')?.textContent?.trim() ?? '';
    const value = extractResultRowText(row);
    if (label || value) results.push({ label, value });
  });

  root.querySelectorAll('.results-col .degradation-table-row').forEach((row) => {
    const year = row.querySelector('.degradation-year')?.textContent?.trim() ?? '';
    const power = row.querySelector('.degradation-power')?.textContent?.trim() ?? '';
    const ratio = row.querySelector('.degradation-ratio')?.textContent?.trim() ?? '';
    if (year || power) results.push({ label: year, value: `${power}${ratio ? ` (${ratio})` : ''}` });
  });

  root.querySelectorAll('.results-col .calc-subtable tr').forEach((tr) => {
    const tds = Array.from(tr.querySelectorAll('td'))
      .map((c) => c.textContent?.trim() ?? '')
      .filter(Boolean);
    if (tds.length >= 2) {
      results.push({ label: tds[0], value: tds.slice(1).join(' · ') });
    } else if (tds.length === 1) {
      results.push({ label: tds[0], value: '' });
    }
  });

  root.querySelectorAll('.results-col .calc-subtable-row').forEach((row) => {
    const cells = Array.from(row.children)
      .map((c) => c.textContent?.trim() ?? '')
      .filter(Boolean);
    if (cells.length >= 2) {
      results.push({ label: cells[0], value: cells.slice(1).join(' · ') });
    }
  });

  const summary = Array.from(root.querySelectorAll('.results-col .result-message'))
    .map((el) => el.textContent?.trim() ?? '')
    .filter(Boolean)
    .join(' | ');

  return { inputs, results, summary: summary || undefined };
}

/** 打开某个计算器时显示在内容区顶部的小工具条：返回总览 + 面包屑 + 公式与依据 + 加入计算书 + 打印/导出 + 收藏星标 */
export default function CalcToolbar({
  calc,
  isFavorite,
  onToggleFavorite,
  onBack,
}: {
  calc: FlatCalc;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onBack: () => void;
}) {
  const { locale, t } = useLocale();
  const { addEntry } = useCalculationBook();
  const { showToast } = useToast();
  const [formulaOpen, setFormulaOpen] = useState(false);
  // 没有公式说明时把入口置灰，避免点开一个只有标题栏的空弹窗
  const hasSpec = Boolean(formulaSpecs[calc.id]);

  const handleAddToBook = () => {
    const snap = snapshotActiveCalc(locale === 'en' ? 'Mode' : '模式');
    addEntry({
      calcId: calc.id,
      title: calc.title,
      titleEn: calc.titleEn,
      categoryTitle: calc.categoryTitle,
      categoryTitleEn: calc.categoryTitleEn,
      inputs: snap.inputs,
      results: snap.results,
      summary: snap.summary,
    });
    showToast(t.calcBookAddedToast, 'good');
  };

  return (
    <>
      <div className="calc-toolbar">
        <button type="button" className="calc-toolbar-back" onClick={onBack}>
          <ArrowLeftIcon size={13} />
          <span>{t.backToHome}</span>
        </button>
        <span className="calc-toolbar-breadcrumb">
          <span className="calc-toolbar-cat">{localizedTitle(locale, calc.categoryTitle, calc.categoryTitleEn)}</span>
          <span className="calc-toolbar-sep">/</span>
          <span className="calc-toolbar-curr">{localizedTitle(locale, calc.title, calc.titleEn)}</span>
        </span>
        <div className="calc-toolbar-actions">
          <button
            type="button"
            className="calc-toolbar-export"
            onClick={() => setFormulaOpen(true)}
            title={hasSpec ? t.formulaBtnTitle : t.formulaMissing}
            disabled={!hasSpec}
          >
            <FormulaIcon size={13} />
            <span>{t.formulaBtnLabel}</span>
          </button>
          <button
            type="button"
            className="calc-toolbar-export calc-toolbar-book"
            onClick={handleAddToBook}
            title={t.calcBookAddLabel}
          >
            <BookOpenIcon size={13} />
            <span>{t.calcBookAddLabel}</span>
          </button>
          <button type="button" className="calc-toolbar-export" onClick={() => window.print()} title={t.exportPrint}>
            <PrintIcon size={14} />
            <span>{t.exportPrint}</span>
          </button>
          <button
            type="button"
            className={`calc-toolbar-star ${isFavorite ? 'active' : ''}`}
            onClick={onToggleFavorite}
            title={isFavorite ? t.favoriteRemove : t.favoriteAdd}
            aria-label={isFavorite ? t.favoriteRemove : t.favoriteAdd}
          >
            <span className="star-pop" key={String(isFavorite)}>
              <StarIcon size={15} filled={isFavorite} />
            </span>
          </button>
        </div>
      </div>
      <FormulaModal calc={calc} open={formulaOpen} onClose={() => setFormulaOpen(false)} />
    </>
  );
}
