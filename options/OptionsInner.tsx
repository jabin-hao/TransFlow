import 'antd/dist/reset.css';
import React, { useEffect, useMemo, useState } from 'react';
import { App, Button, Dropdown, Layout, Menu, Space, Tooltip, Typography } from 'antd';
import logoUrl from 'data-base64:~assets/logo.png';
import { useTranslation } from 'react-i18next';

import { changeUiLanguage } from '~i18n';
import { getUiLocaleMeta, resolveUiLocale, UI_LOCALES } from '~i18n/locales';
import Icon from '~lib/components/Icon';
import { getLocalizedLangLabel } from '~lib/constants/languages';
import { useThemeSettings } from '~lib/settings/settings';
import { useTheme } from '~lib/theme/theme';
import { settingsColors, settingsDesign } from './styles/design';
import About from './pages/about/About';
import CacheSettings from './pages/cache/CacheSettings';
import EngineSettings from './pages/engine/EngineSettings';
import FavoritesSettings from './pages/favorite/FavoritesSettings';
import GeneralSettings from './pages/general/GeneralSettings';
import LanguageSettings from './pages/language/LanguageSettings';
import ShortcutSettings from './pages/shortcut/ShortcutSettings';
import InputTranslateSettings from './pages/translate/InputTranslateSettings';
import PageTranslateSettings from './pages/translate/PageTranslateSettings';
// import PdfTranslateSettings from './pages/translate/PdfTranslateSettings';
import SpeechSettings from './pages/translate/SpeechSettings';
// import SubtitleTranslateSettings from './pages/translate/SubtitleTranslateSettings';
import TextTranslateSettings from './pages/translate/TextTranslateSettings';

const { Title } = Typography;
const { Sider, Content, Header } = Layout;

const themeIconMap = {
  auto: <Icon name="brightness-auto" size={20} />,
  light: <Icon name="sun" size={20} />,
  dark: <Icon name="moon" size={20} />,
};

const themeOrder = ['auto', 'light', 'dark'] as const;

const OptionsInner = () => {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { themeSettings, setUiLanguage } = useThemeSettings();
  const { themeMode, setThemeMode, isDark } = useTheme();
  const colors = settingsColors(isDark);
  const currentUiLang = themeSettings.uiLanguage
    ? resolveUiLocale(themeSettings.uiLanguage)
    : resolveUiLocale(i18n.language);
  const currentLocaleMeta = getUiLocaleMeta(currentUiLang);
  const themeTextMap = {
    auto: t('common.auto'),
    light: t('common.light'),
    dark: t('common.dark'),
  };
  const [selectedKey, setSelectedKey] = useState('general');
  const [openKeys, setOpenKeys] = useState<string[]>([]);

  useEffect(() => {
    if (selectedKey.startsWith('translate-')) {
      setOpenKeys((current) =>
        current.includes('translate') ? current : [...current, 'translate']
      );
    }
  }, [selectedKey]);

  const handleThemeSwitch = () => {
    const index = themeOrder.indexOf(themeMode);
    const next = themeOrder[(index + 1) % themeOrder.length];
    setThemeMode(next);
  };

  const handleLanguageSelect = async (nextUiLang: string) => {
    const resolved = await changeUiLanguage(nextUiLang);
    await setUiLanguage(resolved);
    message.success(i18n.t('nav.interfaceLanguageSaved'));
  };

  const languageMenuItems = useMemo(
    () =>
      UI_LOCALES.map((locale) => {
        const localized = getLocalizedLangLabel(locale.code, i18n.language);
        return {
          key: locale.code,
          label:
            localized && localized !== locale.nativeLabel ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                <span>{locale.nativeLabel}</span>
                <span style={{ color: colors.secondary, fontSize: 12 }}>· {localized}</span>
              </span>
            ) : (
              locale.nativeLabel
            ),
        };
      }),
    [colors.secondary, i18n.language]
  );

  const handleMenuClick = (event: { key: string }) => {
    if (event.key === 'translate') {
      setSelectedKey('translate-text');
      setOpenKeys(['translate']);
      return;
    }

    setSelectedKey(event.key);
  };

  const menuItems = [
    { key: 'general', icon: <Icon name="settings" size={22} />, label: t('nav.generalSettings') },
    { key: 'language', icon: <Icon name="language" size={22} />, label: t('nav.languageSettings') },
    { key: 'engine', icon: <Icon name="manufacturing" size={22} />, label: t('nav.engineSettings') },
    {
      key: 'translate',
      icon: <Icon name="translate" size={22} />,
      label: t('nav.translationSettings'),
      children: [
        { key: 'translate-text', icon: <Icon name="select-all" size={18} />, label: t('nav.textTranslation') },
        { key: 'translate-page', icon: <Icon name="web" size={18} />, label: t('nav.pageTranslation') },
        { key: 'translate-input', icon: <Icon name="keyboard" size={18} />, label: t('nav.inputTranslation') },
        { key: 'translate-speech', icon: <Icon name="volume" size={18} />, label: t('nav.speechSettings') },
        // { key: 'translate-pdf', icon: <Icon name="book" size={18} />, label: t('nav.pdfTranslation') },
        // { key: 'translate-subtitle', icon: <Icon name="edit" size={18} />, label: t('nav.subtitleTranslation') },
      ],
    },
    { key: 'favorites', icon: <Icon name="favorite" size={22} />, label: t('nav.favorites') },
    { key: 'cache', icon: <Icon name="storage" size={22} />, label: t('nav.cache') },
    { key: 'shortcut', icon: <Icon name="keyboard" size={22} />, label: t('nav.shortcutSettings') },
    { key: 'about', icon: <Icon name="info" size={22} />, label: t('nav.about') },
  ];

  const contentMap: Record<string, React.ReactNode> = {
    general: <GeneralSettings themeMode={themeMode} setThemeMode={setThemeMode} />,
    language: <LanguageSettings />,
    engine: <EngineSettings />,
    'translate-text': <TextTranslateSettings />,
    'translate-page': <PageTranslateSettings />,
    'translate-input': <InputTranslateSettings />,
    'translate-speech': <SpeechSettings />,
    // 'translate-pdf': <PdfTranslateSettings />,
    // 'translate-subtitle': <SubtitleTranslateSettings />,
    favorites: <FavoritesSettings />,
    cache: <CacheSettings />,
    shortcut: <ShortcutSettings />,
    about: <About />,
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
        <Header
          style={{
            background: isDark
              ? `linear-gradient(135deg, ${colors.surface} 0%, ${colors.subtle} 100%)`
              : 'linear-gradient(135deg, #ffffff 0%, #f8faff 100%)',
            borderBottom: `1px solid ${colors.border}`,
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            boxShadow: isDark
              ? '0 2px 8px rgba(0, 0, 0, 0.3)'
              : '0 2px 8px rgba(0, 0, 0, 0.06)',
            position: 'sticky',
            top: 0,
            zIndex: 1000,
          }}
        >
          <Space align="center" size={12}>
            <img
              src={logoUrl}
              alt="TransFlow"
              style={{
                width: 36,
                height: 36,
                display: 'block',
                objectFit: 'contain',
              }}
            />
            <Title
              level={3}
              style={{
                margin: 0,
                color: colors.text,
                fontWeight: 600,
                letterSpacing: '0.5px',
              }}
            >
              {t('nav.translator')}
            </Title>
          </Space>

          <div style={{ flex: 1 }} />

          <Space size={8}>
            <Tooltip title={t('nav.openGitHubProject')} placement="bottom">
              <Button
                type="text"
                shape="circle"
                size="large"
                icon={<Icon name="brand-github" size={20} />}
                onClick={() =>
                  window.open('https://github.com/jabin-hao/TransFlow', '_blank')
                }
                style={{
                  color: colors.secondary,
                  border: 'none',
                }}
              />
            </Tooltip>

            <Dropdown
              menu={{
                items: languageMenuItems,
                selectedKeys: [currentUiLang],
                style: {
                  maxHeight: 320,
                  minWidth: 220,
                  overflowY: 'auto',
                  overscrollBehavior: 'contain',
                  paddingInlineEnd: 6,
                },
                onClick: ({ key }) => void handleLanguageSelect(key),
              }}
              trigger={['click']}
              placement="bottomRight"
            >
              <Tooltip
                title={`${t('nav.interfaceLanguage')}: ${currentLocaleMeta.nativeLabel}`}
                placement="bottom"
              >
                <Button
                  type="text"
                  shape="circle"
                  size="large"
                  icon={<Icon name="language" size={20} />}
                  style={{
                    color: colors.secondary,
                    border: 'none',
                  }}
                />
              </Tooltip>
            </Dropdown>

            <Tooltip title={`${t('nav.currentTheme')}: ${themeTextMap[themeMode]}`} placement="bottom">
              <Button
                type="text"
                shape="circle"
                size="large"
                icon={themeIconMap[themeMode]}
                onClick={handleThemeSwitch}
                style={{
                  color: colors.secondary,
                  border: 'none',
                }}
              />
            </Tooltip>
          </Space>
        </Header>

        <Layout>
          <Sider
            width={240}
            style={{
              background: colors.surface,
              borderInlineEnd: `1px solid ${colors.border}`,
              overflow: 'auto',
              height: 'calc(100vh - 64px)',
              position: 'fixed',
              insetInlineStart: 0,
              top: 64,
              bottom: 0,
            }}
          >
            <Menu
              mode="inline"
              theme={isDark ? 'dark' : 'light'}
              selectedKeys={[selectedKey]}
              openKeys={openKeys}
              onOpenChange={setOpenKeys}
              items={menuItems}
              onClick={handleMenuClick}
              style={{
                border: 'none',
                fontSize: settingsDesign.font.body,
                fontWeight: 500,
                height: '100%',
                background: 'transparent',
              }}
            />
          </Sider>

          <Layout style={{ marginInlineStart: 240 }}>
            <Content
              style={{
                padding: 0,
                background: colors.page,
                minHeight: 'calc(100vh - 64px)',
                overflow: 'auto',
              }}
            >
              {contentMap[selectedKey] ?? null}
            </Content>
          </Layout>
        </Layout>
      </Layout>
  );
};

export default OptionsInner;
