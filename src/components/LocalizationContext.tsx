import React, { createContext, useContext, useState, useEffect } from 'react';
import { SiteSettings } from '../types';

interface LocalizationContextValue {
  language: 'tg' | 'ru' | 'en';
  currency: 'TJS' | 'RUB' | 'USD';
  setLanguage: (lang: 'tg' | 'ru' | 'en') => void;
  setCurrency: (curr: 'TJS' | 'RUB' | 'USD') => void;
  t: (key: string) => string;
  formatPrice: (usdPrice: number) => string;
  settings: SiteSettings | null;
  refreshSettings: () => Promise<void>;
  loading: boolean;
}

const LocalizationContext = createContext<LocalizationContextValue | undefined>(undefined);

export function useLocalization() {
  const context = useContext(LocalizationContext);
  if (!context) {
    throw new Error('useLocalization must be used within a LocalizationProvider');
  }
  return context;
}

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  const [language, setLangState] = useState<'tg' | 'ru' | 'en'>('en');
  const [currency, setCurrState] = useState<'TJS' | 'RUB' | 'USD'>('USD');
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [dictionary, setDictionary] = useState<Record<string, Record<string, string>> | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSettings = async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        setDictionary(data.dictionary);
      }
    } catch (e) {
      console.error('Failed to load localization settings:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Detect language relative to browser locale
    const savedLang = localStorage.getItem('apphub_lang');
    if (savedLang && ['tg', 'ru', 'en'].includes(savedLang)) {
      setLangState(savedLang as 'tg' | 'ru' | 'en');
    } else {
      const browserLang = navigator.language.slice(0, 2);
      if (['tg', 'tj'].includes(browserLang)) {
        setLangState('tg');
      } else if (browserLang === 'ru') {
        setLangState('ru');
      } else {
        setLangState('en');
      }
    }

    const savedCurr = localStorage.getItem('apphub_curr');
    if (savedCurr && ['TJS', 'RUB', 'USD'].includes(savedCurr)) {
      setCurrState(savedCurr as 'TJS' | 'RUB' | 'USD');
    } else {
      setCurrState('USD');
    }

    refreshSettings();
  }, []);

  const setLanguage = (lang: 'tg' | 'ru' | 'en') => {
    setLangState(lang);
    localStorage.setItem('apphub_lang', lang);
  };

  const setCurrency = (curr: 'TJS' | 'RUB' | 'USD') => {
    setCurrState(curr);
    localStorage.setItem('apphub_curr', curr);
  };

  const t = (key: string): string => {
    if (dictionary && dictionary[language] && dictionary[language][key]) {
      return dictionary[language][key];
    }
    // Fallback to English dictionary inside local context
    if (dictionary && dictionary['en'] && dictionary['en'][key]) {
      return dictionary['en'][key];
    }
    // Pretty print missing keys
    return key.replace(/_/g, ' ');
  };

  const formatPrice = (usdPrice: number): string => {
    if (usdPrice === 0) {
      return t('badge_free');
    }
    
    // Convert relative to exchange rates
    const rates = settings?.exchangeRates || { USD: 1, TJS: 10.9, RUB: 92.5 };
    const rate = rates[currency] || 1.0;
    const converted = usdPrice * rate;

    // Beautiful native currency formats
    switch (currency) {
      case 'TJS':
        return `${converted.toFixed(2)} TJS`;
      case 'RUB':
        return `${converted.toFixed(0)} ₽`;
      case 'USD':
      default:
        return `$${converted.toFixed(2)}`;
    }
  };

  return (
    <LocalizationContext.Provider value={{
      language,
      currency,
      setLanguage,
      setCurrency,
      t,
      formatPrice,
      settings,
      refreshSettings,
      loading
    }}>
      {children}
    </LocalizationContext.Provider>
  );
}
