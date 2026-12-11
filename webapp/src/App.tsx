import { useEffect, useState } from 'react';
import './App.css';
import { categories, findCalc } from './modules/registry';
import { componentMap } from './modules/componentMap';
import Sidebar from './components/Sidebar';
import MobileNav from './components/MobileNav';
import Home from './components/Home';
import SearchBox from './components/SearchBox';
import ThemeToggle from './components/ThemeToggle';
import LanguageToggle from './components/LanguageToggle';
import CalcToolbar from './components/CalcToolbar';
import ErrorBoundary from './components/ErrorBoundary';
import ProjectModal from './components/ProjectModal';
import CalculationBookDrawer from './components/CalculationBookDrawer';
import { BookOpenIcon, FolderIcon, SolarBrandIcon } from './components/Icons';
import { useTheme } from './hooks/useTheme';
import { useFavorites } from './hooks/useFavorites';
import { useToast } from './hooks/useToast';
import { useLocale } from './i18n/LocaleContext';
import { useProjects } from './state/ProjectProvider';
import { useCalculationBook } from './state/CalculationBookProvider';

export const App = () => {
  const [selected, setSelected] = useState<string | null>(null);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [calcBookOpen, setCalcBookOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const { favorites, isFavorite, toggleFavorite, recents, pushRecent } = useFavorites();
  const { t } = useLocale();
  const { showToast } = useToast();

  // 存储写失败（配额满）统一提示：同一分钟内只报一次，避免连续输入时 Toast 刷屏
  useEffect(() => {
    let lastWarnAt = 0;
    const handler = () => {
      const now = Date.now();
      if (now - lastWarnAt < 60_000) return;
      lastWarnAt = now;
      showToast(t.storageWriteFailedToast, 'warn');
    };
    window.addEventListener('pv-toolbox:storage-write-error', handler);
    return () => window.removeEventListener('pv-toolbox:storage-write-error', handler);
  }, [showToast, t]);
  const { activeProject, activeProjectId } = useProjects();
  const { entries: bookEntries } = useCalculationBook();

  const ActiveComponent = selected ? componentMap[selected] : null;
  const activeCalc = selected ? findCalc(selected) : undefined;

  const handleSelect = (id: string | null) => {
    setSelected(id);
    if (id) pushRecent(id);
  };

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        window.print();
        return;
      }
      if (e.altKey && e.key === 'ArrowLeft') {
        if (selected !== null) {
          e.preventDefault();
          setSelected(null);
        }
        return;
      }
      if (e.key === 'Escape') {
        if (calcBookOpen) {
          setCalcBookOpen(false);
        } else if (projectModalOpen) {
          setProjectModalOpen(false);
        } else if (selected !== null) {
          const target = e.target as HTMLElement | null;
          const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
          if (!isInput && !document.querySelector('.modal-backdrop')) {
            setSelected(null);
          }
        }
      }
    };
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => document.removeEventListener('keydown', handleGlobalKeyDown);
  }, [calcBookOpen, projectModalOpen, selected]);

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="header-left">
          <button
            type="button"
            className="header-brand-btn"
            onClick={() => handleSelect(null)}
            title={t.navHome}
          >
            <span className="app-logo" aria-hidden="true">
              <SolarBrandIcon size={18} />
            </span>
            <span className="header-title-group">
              <span className="header-title-text">{t.appTitle}</span>
              <span className="header-subtitle-text">{t.appSubtitle}</span>
            </span>
          </button>
        </div>
        <div className="header-right">
          <button
            type="button"
            className="header-pill-btn"
            onClick={() => setProjectModalOpen(true)}
            title={t.projectsBtnTitle}
          >
            <FolderIcon size={14} />
            <span className="header-pill-text">{activeProject.name}</span>
          </button>
          <button
            type="button"
            className="header-pill-btn"
            onClick={() => setCalcBookOpen(true)}
            title={t.calcBookTitle}
          >
            <BookOpenIcon size={14} />
            <span className="header-pill-label">{t.calcBookBtnLabel}</span>
            {bookEntries.length > 0 ? <span className="header-badge">{bookEntries.length}</span> : null}
          </button>
          <SearchBox onSelect={handleSelect} />
          <LanguageToggle />
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      <MobileNav categories={categories} selected={selected} onSelect={handleSelect} favorites={favorites} />

      <div className="app-body">
        <Sidebar
          categories={categories}
          selected={selected}
          onSelect={handleSelect}
          favorites={favorites}
          onToggleFavorite={toggleFavorite}
        />
        <main className="app-main">
          <div className="page-transition" key={`${activeProjectId}:${selected ?? '__home__'}`}>
            {ActiveComponent && activeCalc ? (
              <>
                <CalcToolbar
                  calc={activeCalc}
                  isFavorite={isFavorite(activeCalc.id)}
                  onToggleFavorite={() => toggleFavorite(activeCalc.id)}
                  onBack={() => handleSelect(null)}
                />
                <ErrorBoundary>
                  <ActiveComponent />
                </ErrorBoundary>
              </>
            ) : (
              <Home
                categories={categories}
                onSelect={handleSelect}
                favorites={favorites}
                recents={recents}
                isFavorite={isFavorite}
                onToggleFavorite={toggleFavorite}
              />
            )}
          </div>
        </main>
      </div>

      <ProjectModal open={projectModalOpen} onClose={() => setProjectModalOpen(false)} />
      <CalculationBookDrawer open={calcBookOpen} onClose={() => setCalcBookOpen(false)} />
    </div>
  );
};

export default App;
