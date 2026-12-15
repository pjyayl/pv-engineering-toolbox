import { useEffect, useState } from 'react';
import { useCalculationBook } from '../state/CalculationBookProvider';
import { useProjects } from '../state/ProjectProvider';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { useToast } from '../hooks/useToast';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BookOpenIcon,
  CloseIcon,
  DownloadIcon,
  PrintIcon,
  TrashIcon,
} from './Icons';

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvCell(val: string): string {
  // 公式注入防护：以 = + - @ 或制表/回车开头的单元格在 Excel/Sheets 中会被当公式执行，
  // 前缀加单引号中和（显示时单引号不显示，取数方注意）。带引号字段同样执行，故对全部单元格生效。
  const neutralized = /^[=+\-@\t\r]/.test(val) ? `'${val}` : val;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

function escapeMd(val: string): string {
  // Markdown 注入防护：转义会破坏结构或触发外链加载的字符，防止备注/标签原文插入导致预览器加载外链
  return val.replace(/\\/g, '\\\\').replace(/([`*_{}[\]()#+\-.!|<>])/g, '\\$1');
}

export default function CalculationBookDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { locale, t } = useLocale();
  const { showToast } = useToast();
  const { activeProject } = useProjects();
  const { entries, removeEntry, moveEntry, updateNote, clearProjectEntries } = useCalculationBook();
  /** 清空计算书需二次确认（误触不可恢复） */
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    return () => {
      document.body.removeAttribute('data-print-mode');
    };
  }, [open]);

  const handleExportMd = () => {
    if (entries.length === 0) {
      showToast(t.calcBookNoEntriesToast, 'warn');
      return;
    }
    const lines: string[] = [
      `# ${t.calcBookTitle} — ${activeProject.name}`,
      '',
      `> ${new Date().toLocaleString()}`,
      '',
    ];
    entries.forEach((entry, idx) => {
      const title = localizedTitle(locale, entry.title, entry.titleEn);
      const cat = localizedTitle(locale, entry.categoryTitle, entry.categoryTitleEn);
      lines.push(`## ${idx + 1}. ${escapeMd(title)} (${escapeMd(cat)})`);
      if (entry.note.trim()) {
        lines.push(`**Note:** ${escapeMd(entry.note.trim())}`);
      }
      lines.push('');
      if (entry.inputs.length > 0) {
        lines.push(`### ${t.calcBookInputsHeader}`);
        entry.inputs.forEach((it) => lines.push(`- **${escapeMd(it.label)}**: ${escapeMd(it.value)}`));
        lines.push('');
      }
      if (entry.results.length > 0) {
        lines.push(`### ${t.calcBookResultsHeader}`);
        entry.results.forEach((rt) => lines.push(`- **${escapeMd(rt.label)}**: ${escapeMd(rt.value)}`));
        lines.push('');
      }
      if (entry.summary) {
        lines.push(`> ${escapeMd(entry.summary)}`);
        lines.push('');
      }
    });
    const safeName = activeProject.name.replace(/[\\/:*?"<>|]/g, '_');
    downloadTextFile(`${safeName}-calculation-book.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
    showToast(t.calcBookExportedToast, 'good');
  };

  const handleExportCsv = () => {
    if (entries.length === 0) {
      showToast(t.calcBookNoEntriesToast, 'warn');
      return;
    }
    const rows: string[] = [
      [
        csvCell(t.csvColIndex),
        csvCell(t.csvColCalculator),
        csvCell(t.csvColSection),
        csvCell(t.csvColParameter),
        csvCell(t.csvColValue),
        csvCell(t.csvColNote),
      ].join(','),
    ];
    entries.forEach((entry, idx) => {
      const title = localizedTitle(locale, entry.title, entry.titleEn);
      entry.inputs.forEach((it) => {
        rows.push([csvCell(String(idx + 1)), csvCell(title), csvCell(t.calcBookInputsHeader), csvCell(it.label), csvCell(it.value), csvCell(entry.note)].join(','));
      });
      entry.results.forEach((rt) => {
        rows.push([csvCell(String(idx + 1)), csvCell(title), csvCell(t.calcBookResultsHeader), csvCell(rt.label), csvCell(rt.value), csvCell(entry.note)].join(','));
      });
    });
    const safeName = activeProject.name.replace(/[\\/:*?"<>|]/g, '_');
    downloadTextFile(`${safeName}-calculation-book.csv`, `\uFEFF${rows.join('\n')}`, 'text/csv;charset=utf-8');
    showToast(t.calcBookExportedToast, 'good');
  };

  const handlePrintBook = () => {
    if (entries.length === 0) {
      showToast(t.calcBookNoEntriesToast, 'warn');
      return;
    }
    document.body.setAttribute('data-print-mode', 'book');
    const cleanup = () => {
      document.body.removeAttribute('data-print-mode');
      window.removeEventListener('afterprint', cleanup);
      window.removeEventListener('focus', onFocusCleanup);
    };
    const onFocusCleanup = () => {
      window.setTimeout(cleanup, 250);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(() => {
      window.addEventListener('focus', onFocusCleanup, { once: true });
    }, 300);
  };

  return (
    <>
      {open ? (
        <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={t.calcBookTitle}>
          <aside className="calc-book-drawer" onClick={(e) => e.stopPropagation()}>
            <header className="drawer-header">
              <div className="modal-title-wrap">
                <span className="modal-icon">
                  <BookOpenIcon size={15} />
                </span>
                <div>
                  <h2 className="modal-title">{t.calcBookTitle}</h2>
                  <div className="modal-subtitle">{t.calcBookSubtitle(activeProject.name, entries.length)}</div>
                </div>
              </div>
              <button type="button" className="modal-close-btn" onClick={onClose} aria-label={t.closeModal}>
                <CloseIcon size={15} />
              </button>
            </header>

            <div className="drawer-toolbar">
              <button type="button" className="preset-btn" onClick={handleExportMd}>
                <DownloadIcon size={12} />
                <span>{t.calcBookExportMd}</span>
              </button>
              <button type="button" className="preset-btn" onClick={handleExportCsv}>
                <DownloadIcon size={12} />
                <span>{t.calcBookExportCsv}</span>
              </button>
              <button type="button" className="preset-btn active" onClick={handlePrintBook}>
                <PrintIcon size={12} />
                <span>{t.calcBookPrintPdf}</span>
              </button>
              {entries.length > 0 && !confirmClear ? (
                <button
                  type="button"
                  className="preset-btn preset-btn-danger"
                  onClick={() => setConfirmClear(true)}
                >
                  <TrashIcon size={12} />
                  <span>{t.calcBookClearAll}</span>
                </button>
              ) : null}
              {entries.length > 0 && confirmClear ? (
                <>
                  <span className="drawer-confirm-hint" role="alert">{t.calcBookClearConfirmHint(entries.length)}</span>
                  <button
                    type="button"
                    className="preset-btn preset-btn-danger"
                    onClick={() => {
                      clearProjectEntries();
                      setConfirmClear(false);
                      showToast(t.calcBookClearedToast, 'default');
                    }}
                  >
                    <TrashIcon size={12} />
                    <span>{t.calcBookClearConfirmBtn}</span>
                  </button>
                  <button type="button" className="preset-btn" onClick={() => setConfirmClear(false)}>
                    {t.projectCancelBtn}
                  </button>
                </>
              ) : null}
            </div>

            <div className="drawer-body">
              {entries.length === 0 ? (
                <div className="drawer-empty">{t.calcBookEmpty}</div>
              ) : (
                entries.map((entry, idx) => (
                  <article className="book-entry-card" key={entry.id}>
                    <div className="book-entry-head">
                      <div>
                        <span className="book-entry-index">#{idx + 1}</span>
                        <span className="book-entry-title">{localizedTitle(locale, entry.title, entry.titleEn)}</span>
                        <span className="book-entry-cat">
                          {localizedTitle(locale, entry.categoryTitle, entry.categoryTitleEn)}
                        </span>
                      </div>
                      <div className="book-entry-actions">
                        <button
                          type="button"
                          className="icon-ghost-btn"
                          disabled={idx === 0}
                          onClick={() => moveEntry(entry.id, 'up')}
                          title={t.calcBookMoveUp}
                          aria-label={t.calcBookMoveUp}
                        >
                          <ArrowUpIcon size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-ghost-btn"
                          disabled={idx === entries.length - 1}
                          onClick={() => moveEntry(entry.id, 'down')}
                          title={t.calcBookMoveDown}
                          aria-label={t.calcBookMoveDown}
                        >
                          <ArrowDownIcon size={13} />
                        </button>
                        <button
                          type="button"
                          className="icon-ghost-btn icon-ghost-danger"
                          onClick={() => removeEntry(entry.id)}
                          title={t.calcBookDelete}
                          aria-label={t.calcBookDelete}
                        >
                          <TrashIcon size={13} />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      className="book-entry-note-input"
                      placeholder={t.calcBookNotePlaceholder}
                      maxLength={500}
                      value={entry.note}
                      onChange={(e) => updateNote(entry.id, e.target.value)}
                    />

                    <div className="book-entry-cols">
                      <div className="book-entry-col">
                        <div className="book-entry-col-title">{t.calcBookInputsHeader}</div>
                        {entry.inputs.map((it, i) => (
                          <div className="book-entry-kv" key={i}>
                            <span>{it.label}</span>
                            <span>{it.value}</span>
                          </div>
                        ))}
                      </div>
                      <div className="book-entry-col">
                        <div className="book-entry-col-title">{t.calcBookResultsHeader}</div>
                        {entry.results.map((rt, i) => (
                          <div className="book-entry-kv" key={i}>
                            <span>{rt.label}</span>
                            <span className="book-entry-val">{rt.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    {entry.summary ? <div className="book-entry-summary">{entry.summary}</div> : null}
                  </article>
                ))
              )}
            </div>
          </aside>
        </div>
      ) : null}

      {/* 仅在打印整本计算书时显示（data-print-mode="book"） */}
      <section className="book-print-sheet" aria-hidden="true">
        <h1>
          {t.calcBookTitle} — {activeProject.name}
        </h1>
        <p className="book-print-meta">{t.calcBookSubtitle(activeProject.name, entries.length)}</p>
        {entries.map((entry, idx) => (
          <div className="book-print-entry" key={entry.id}>
            <h2>
              {idx + 1}. {localizedTitle(locale, entry.title, entry.titleEn)} (
              {localizedTitle(locale, entry.categoryTitle, entry.categoryTitleEn)})
            </h2>
            {entry.note.trim() ? <p className="book-print-note">{entry.note}</p> : null}
            <div className="book-print-grid">
              <div>
                <h3>{t.calcBookInputsHeader}</h3>
                {entry.inputs.map((it, i) => (
                  <div className="book-entry-kv" key={i}>
                    <span>{it.label}</span>
                    <span>{it.value}</span>
                  </div>
                ))}
              </div>
              <div>
                <h3>{t.calcBookResultsHeader}</h3>
                {entry.results.map((rt, i) => (
                  <div className="book-entry-kv" key={i}>
                    <span>{rt.label}</span>
                    <span className="book-entry-val">{rt.value}</span>
                  </div>
                ))}
              </div>
            </div>
            {entry.summary ? <p className="book-print-summary">{entry.summary}</p> : null}
          </div>
        ))}
        <p className="print-disclaimer">{t.printDisclaimer(new Date().toLocaleString(), activeProject.name)}</p>
      </section>
    </>
  );
}
