/**
 * Handle react context and IntlProvider setup for i18n in the app.
 * Pull from locale JSON files and provide a way to switch languages across the app.
 */

import React, { createContext, useEffect, useMemo, useState, useContext } from 'react';
import { IntlProvider } from 'react-intl';

// Import the JSON files
import en from './locales/en.json';
import fr from './locales/fr.json';
import ha from './locales/ha.json';

const messages = { en, fr, ha };
const DEFAULT_LOCALE = 'en';
const LOCALE_STORAGE_KEY = 'appLocale';
const SUPPORTED_LOCALES = ['en', 'fr', 'ha'];

const LanguageContext = createContext({
    locale: DEFAULT_LOCALE,
    setLocale: () => {},
    supportedLocales: SUPPORTED_LOCALES,
});

// Try to resolve the initial locale from localStorage, then browser settings, then default
function resolveInitialLocale() {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved && SUPPORTED_LOCALES.includes(saved)) {
        return saved;
    }

    const browserLocale = navigator.language?.split('-')[0] ?? DEFAULT_LOCALE;
    if (SUPPORTED_LOCALES.includes(browserLocale)) {
        return browserLocale;
    }

    return DEFAULT_LOCALE;
}

export function LanguageProvider({ children }) {
    const [locale, setLocaleState] = useState(resolveInitialLocale);

    useEffect(() => {
        localStorage.setItem(LOCALE_STORAGE_KEY, locale);
        document.documentElement.lang = locale;
    }, [locale]);

    useEffect(() => {
        const handleLocaleUpdated = (event) => {
            const nextLocale = event?.detail?.locale;
            if (nextLocale && SUPPORTED_LOCALES.includes(nextLocale)) {
                setLocaleState(nextLocale);
            }
        };

        window.addEventListener('app-locale-updated', handleLocaleUpdated);
        return () => {
            window.removeEventListener('app-locale-updated', handleLocaleUpdated);
        };
    }, []);

    const setLocale = (nextLocale) => {
        if (SUPPORTED_LOCALES.includes(nextLocale)) {
            setLocaleState(nextLocale);
        }
    };

    const contextValue = useMemo(
        () => ({ locale, setLocale, supportedLocales: SUPPORTED_LOCALES }),
        [locale]
    );

    return (
        <LanguageContext.Provider value={contextValue}>
            <IntlProvider locale={locale} messages={messages[locale]} defaultLocale={DEFAULT_LOCALE}>
                {children}
            </IntlProvider>
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    return useContext(LanguageContext);
}

export { messages, SUPPORTED_LOCALES, DEFAULT_LOCALE };
