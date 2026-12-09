import React, { useEffect, useState } from 'react';
import { App } from 'antd';
import type { Locale } from 'antd/es/locale';
import { I18nextProvider } from 'react-i18next';

import { initI18n } from '~i18n';
import { loadAntdLocale } from '~lib/theme/antdLocale';
import { ThemeProvider } from '~lib/theme/theme';
import i18n from '../i18n';
import PopupInner from './PopupInner';
import '~lib/theme/scrollbar.css';
import './styles/index.css';

function Popup() {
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
        console.error('Failed to initialize popup i18n:', error);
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
          <div
            style={{
              width: '100%',
              height: 'auto',
              margin: 0,
              padding: 0,
              overflow: 'hidden',
            }}
          >
            <PopupInner />
          </div>
        </App>
      </I18nextProvider>
    </ThemeProvider>
  );
}

export default Popup;
