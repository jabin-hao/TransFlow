import React from 'react';
import { Button, Space, Tag } from 'antd';
import logoUrl from 'data-base64:~assets/logo.png';
import { useTranslation } from 'react-i18next';

import BrandBadgeIcon from '~lib/components/BrandBadgeIcon';
import Icon from '~lib/components/Icon';
import { CHANGELOG_RELEASES } from '~lib/constants/changelog';
import { useTheme } from '~lib/theme/theme';
import SettingsGroup from '../../components/SettingsGroup';
import SettingsItem from '../../components/SettingsItem';
import SettingsPageContainer from '../../components/SettingsPageContainer';
import { settingsColors, settingsDesign } from '../../styles/design';

const STORE_LINKS = [
  {
    brand: 'chrome',
    labelKey: 'Chrome Web Store',
    url: 'https://chromewebstore.google.com/detail/transflow-multi-engine-we/acpaanppcbiahihaijlomhmjegfahbnn',
  },
  {
    brand: 'edge',
    labelKey: 'Microsoft Edge Add-ons',
    url: 'https://microsoftedge.microsoft.com/addons/detail/ipankmalhplljfamhajnppdplhjkapbh',
  },
  {
    brand: 'firefox',
    labelKey: 'Firefox Add-ons',
    url: 'https://addons.mozilla.org/firefox/addon/transflow/',
  },
] as const;

const About: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { isDark } = useTheme();
  const colors = settingsColors(isDark);

  const isZh = i18n.language.toLowerCase().startsWith('zh');
  const localePrefix = isZh ? 'zh' : 'en';
  const runtimeVersion = chrome.runtime?.getManifest?.()?.version ?? '1.0.0';

  const renderSectionList = (title: string, items: string[]) => {
    if (items.length === 0) {
      return null;
    }

    return (
      <div style={{ marginTop: 14 }}>
        <div
          style={{
            fontSize: settingsDesign.font.label,
            lineHeight: settingsDesign.lineHeight.label,
            fontWeight: 600,
            color: colors.text,
            marginBottom: 6,
          }}
        >
          {title}
        </div>
        <ul
          style={{
            margin: 0,
            paddingLeft: 20,
            fontSize: settingsDesign.font.body,
            lineHeight: settingsDesign.lineHeight.body,
            color: colors.secondary,
          }}
        >
          {items.map((item) => (
            <li key={item} style={{ marginBottom: 4 }}>
              {item}
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <SettingsPageContainer
      title={t('About TransFlow')}
      description={t('Version information, store links, and release changelog')}
    >
      <SettingsGroup title={t('Extension information')} first>
        <div
          style={{
            padding: '20px 24px',
            borderRadius: settingsDesign.radius.panel,
            background: colors.subtle,
            border: `1px solid ${colors.border}`,
            marginBottom: settingsDesign.spacing.item,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
              <img
                src={logoUrl}
                alt="TransFlow"
                style={{
                  width: 48,
                  height: 48,
                  display: 'block',
                  objectFit: 'contain',
                  flexShrink: 0,
                }}
              />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 4,
                  }}
                >
                  <span
                    style={{
                      fontSize: settingsDesign.font.sectionTitle,
                      lineHeight: settingsDesign.lineHeight.sectionTitle,
                      fontWeight: 600,
                      color: colors.text,
                    }}
                  >
                    {t('Web Translator Extension')}
                  </span>
                  <Tag color="blue">{`v${runtimeVersion}`}</Tag>
                  <Tag>Manifest V3</Tag>
                  <Tag>Apache-2.0</Tag>
                </div>
                <div
                  style={{
                    fontSize: settingsDesign.font.description,
                    lineHeight: settingsDesign.lineHeight.description,
                    color: colors.secondary,
                  }}
                >
                  {t(
                    'This extension supports selection translation, language switching, and automatic translation.'
                  )}
                </div>
              </div>
            </div>

            <Space wrap size={8}>
              <Button
                type="primary"
                icon={<Icon name="web" size={16} />}
                onClick={() =>
                  window.open(`https://translator-publish-page.vercel.app/${localePrefix}/guide/`, '_blank')
                }
              >
                {t('Website & Docs')}
              </Button>
              <Button
                icon={<Icon name="brand-github" size={16} />}
                onClick={() => window.open('https://github.com/jabin-hao/TransFlow', '_blank')}
              >
                GitHub
              </Button>
              <Button
                onClick={() =>
                  window.open('https://github.com/jabin-hao/TransFlow/issues', '_blank')
                }
              >
                {t('Issues')}
              </Button>
              <Button
                onClick={() =>
                  window.open(`https://translator-publish-page.vercel.app/${localePrefix}/privacy/`, '_blank')
                }
              >
                {t('Privacy Policy')}
              </Button>
            </Space>
          </div>
        </div>

        <SettingsItem label={t('Version')}>
          <Space wrap size={12} align="center">
            <span style={{ fontWeight: 600, color: colors.text }}>{`v${runtimeVersion}`}</span>
            <a
              href="https://github.com/jabin-hao/TransFlow/releases"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--ant-color-primary)' }}
            >
              {t('Release notes')}
            </a>
          </Space>
        </SettingsItem>

        <SettingsItem label={t('Author')}>
          <span style={{ color: colors.text }}>Jason Hao · Apache-2.0</span>
        </SettingsItem>

        <SettingsItem label={t('Official stores')} style={{ marginBottom: 0 }}>
          <Space wrap size={8}>
            {STORE_LINKS.map((store) => (
              <Button
                key={store.brand}
                onClick={() => window.open(store.url, '_blank')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <BrandBadgeIcon brand={store.brand} size={15} />
                <span>{t(store.labelKey)}</span>
              </Button>
            ))}
          </Space>
        </SettingsItem>
      </SettingsGroup>

      <SettingsGroup title={t('Changelog')}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {CHANGELOG_RELEASES.map((release) => {
            const localized = isZh ? release.zh : release.en;

            return (
              <div
                key={release.version}
                style={{
                  padding: '20px 24px',
                  borderRadius: settingsDesign.radius.panel,
                  background: colors.subtle,
                  border: `1px solid ${colors.border}`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    paddingBottom: 12,
                    borderBottom: `1px solid ${colors.border}`,
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                    <span
                      style={{
                        fontSize: settingsDesign.font.sectionTitle,
                        lineHeight: settingsDesign.lineHeight.sectionTitle,
                        fontWeight: 600,
                        color: colors.text,
                      }}
                    >
                      {release.version}
                    </span>
                    {release.latest && <Tag color="green">{t('Latest')}</Tag>}
                    <span
                      style={{
                        fontSize: settingsDesign.font.description,
                        lineHeight: settingsDesign.lineHeight.description,
                        color: colors.secondary,
                      }}
                    >
                      {release.date}
                    </span>
                  </div>

                  <a
                    href={release.releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      fontSize: settingsDesign.font.description,
                      color: 'var(--ant-color-primary)',
                    }}
                  >
                    GitHub Release
                  </a>
                </div>

                <div
                  style={{
                    marginTop: 12,
                    fontSize: settingsDesign.font.body,
                    lineHeight: settingsDesign.lineHeight.body,
                    fontWeight: 600,
                    color: colors.text,
                  }}
                >
                  {localized.title}
                </div>

                {renderSectionList(t('New features'), localized.features)}
                {renderSectionList(t('Improvements'), localized.improvements)}
                {renderSectionList(t('Bug fixes'), localized.fixes)}
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 16 }}>
          <a
            href={`https://translator-publish-page.vercel.app/${localePrefix}/changelog/`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: settingsDesign.font.description,
              color: 'var(--ant-color-primary)',
            }}
          >
            {t('View full changelog on website')}
          </a>
        </div>
      </SettingsGroup>
    </SettingsPageContainer>
  );
};

export default About;
