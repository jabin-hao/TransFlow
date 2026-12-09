import React, { useEffect, useState } from 'react';
import { App } from 'antd';
import type { Locale } from 'antd/es/locale';
import { I18nextProvider } from 'react-i18next';

import { loadAntdLocale } from '~lib/theme/antdLocale';
import '~lib/theme/scrollbar.css';
import { ThemeProvider } from '~lib/theme/theme';
import { initI18n } from '~i18n';
import i18n from '../i18n';
import OptionsInner from './OptionsInner';

const OptionsRoot = () => {
  const [i18nReady, setI18nReady] = useState(false);
  const [antdLocale, setAntdLocale] = useState<Locale | undefined>(undefined);

  useEffect(() => {
    let active = true;

    const syncAntdLocale = (lng: string) => {
      void loadAntdLocale(lng).then((resolved) => {
        if (active) {
          setAntdLocale(resolved);
        }
      });
    };

    initI18n()
      .then((initialLocale) => {
        syncAntdLocale(initialLocale);
      })
      .catch((error) => {
        console.error('Failed to initialize options i18n:', error);
      })
      .finally(() => {
        if (active) {
          setI18nReady(true);
        }
      });

    i18n.on('languageChanged', syncAntdLocale);
    return () => {
      active = false;
      i18n.off('languageChanged', syncAntdLocale);
    };
  }, []);

  if (!i18nReady) {
    return null;
  }

  return (
    <ThemeProvider antdLocale={antdLocale}>
      <I18nextProvider i18n={i18n}>
        <App>
          <OptionsInner />
        </App>
      </I18nextProvider>
    </ThemeProvider>
  );
};

export default OptionsRoot;
