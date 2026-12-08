import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { LocaleProvider } from './i18n/LocaleContext';
import { SharedValuesProvider } from './state/SharedValuesProvider';
import { ProjectProvider } from './state/ProjectProvider';
import { CalculationBookProvider } from './state/CalculationBookProvider';
import { ToastProvider } from './hooks/useToast';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LocaleProvider>
      <ToastProvider>
        <ProjectProvider>
          <CalculationBookProvider>
            <SharedValuesProvider>
              <App />
            </SharedValuesProvider>
          </CalculationBookProvider>
        </ProjectProvider>
      </ToastProvider>
    </LocaleProvider>
  </React.StrictMode>,
);
