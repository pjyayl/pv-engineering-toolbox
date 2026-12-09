import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FlatCalc } from '../modules/registry';
import { formulaSpecs } from '../modules/formulaSpecs';
import { useLocale, localizedTitle } from '../i18n/LocaleContext';
import { CloseIcon, FormulaIcon } from './Icons';

export default function FormulaModal({
  calc,
  open,
  onClose,
}: {
  calc: FlatCalc;
  open: boolean;
  onClose: () => void;
}) {
  const { locale, t } = useLocale();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  const spec = formulaSpecs[calc.id];

  return createPortal(
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={t.formulaModalTitle}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <div className="modal-title-wrap">
            <span className="modal-icon">
              <FormulaIcon size={15} />
            </span>
            <div>
              <h2 className="modal-title">{t.formulaModalTitle}</h2>
              <div className="modal-subtitle">{localizedTitle(locale, calc.title, calc.titleEn)}</div>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label={t.closeModal}>
            <CloseIcon size={15} />
          </button>
        </header>

        {spec ? (
          <div className="modal-body">
            <section className="formula-section">
              <h3 className="formula-section-title">{t.formulaEquations}</h3>
              <div className="formula-code-box">
                {spec.equations.map((eq, i) => (
                  <div className="formula-equation-line" key={i}>
                    {eq}
                  </div>
                ))}
              </div>
            </section>

            <section className="formula-section">
              <h3 className="formula-section-title">{t.formulaVariables}</h3>
              <ul className="formula-var-list">
                {spec.variables[locale].map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="formula-section">
              <h3 className="formula-section-title">{t.formulaStandards}</h3>
              <div className="formula-std-row">
                {spec.standards.map((std, i) => (
                  <span className="formula-std-badge" key={i}>
                    {std}
                  </span>
                ))}
              </div>
            </section>

            <section className="formula-section">
              <h3 className="formula-section-title">{t.formulaAssumptions}</h3>
              <p className="formula-assumption-text">{spec.assumptions[locale]}</p>
            </section>
          </div>
        ) : (
          <div className="modal-body">
            <p className="formula-assumption-text">{t.formulaMissing}</p>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
