import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/fredoka';
import './index.css';
import { startTransition, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import App from './App';
import { I18nProvider, loadI18n, type I18n } from './i18n';
import { LOCALE_INFO, localeFromPath, localePrefix } from './i18n/locales';
import { id } from './i18n/messages/id';
import { createStorage } from './lib/storage';

// Decided once at start-up: localStorage if it truly works, memory otherwise.
const storage = createStorage();

// The address says the language ("/en/…"); the router works below that prefix.
const locale = localeFromPath(window.location.pathname);
document.documentElement.lang = LOCALE_INFO[locale].htmlLang;

const root = createRoot(document.getElementById('root')!);
const render = (i18n: I18n) =>
  // As a transition, React splits the first render into short tasks instead of
  // one long one that blocks the main thread on a slow phone.
  startTransition(() => {
    root.render(
      <StrictMode>
        <I18nProvider value={i18n}>
          <BrowserRouter basename={localePrefix(locale) || undefined}>
            <App storage={storage} />
          </BrowserRouter>
        </I18nProvider>
      </StrictMode>,
    );
  });

// If a language's text can't be fetched (offline), the app still works, in Indonesian.
loadI18n(locale).then(render, () => render({ locale, t: id, translations: {} }));
