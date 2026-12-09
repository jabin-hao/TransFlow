import React from "react"
import { Button, InputNumber, Radio, Select, Slider, Space, Switch } from "antd"
import { useTranslation } from "react-i18next"
import Icon from "~lib/components/Icon"
import SettingsPageContainer from "../../components/SettingsPageContainer"
import SettingsGroup from "../../components/SettingsGroup"
import SettingsItem from "../../components/SettingsItem"

const { Option } = Select

type SubtitleDisplayMode = "overlay" | "replace" | "dual"
type SubtitlePlatform = "youtube" | "bilibili" | "netflix" | "prime"
type SubtitleSpeechLanguage = "auto" | "zh-CN" | "en" | "ja" | "ko"
type SubtitleSpeechAccuracy = "fast" | "balanced" | "high"
type SubtitlePosition = "top" | "center" | "bottom"

interface SubtitlePlatforms {
  youtube: boolean
  bilibili: boolean
  netflix: boolean
  prime: boolean
}

interface SubtitleSpeechToTextSettings {
  enabled: boolean
  language: SubtitleSpeechLanguage
  accuracy: SubtitleSpeechAccuracy
}

interface SubtitleStyleSettings {
  fontSize: number
  fontColor: string
  backgroundColor: string
  position: SubtitlePosition
  fontFamily: string
}

interface SubtitleSettingsState {
  enabled: boolean
  autoDetectLanguage: boolean
  autoTranslate: boolean
  supportedPlatforms: SubtitlePlatforms
  speechToText: SubtitleSpeechToTextSettings
  subtitleStyle: SubtitleStyleSettings
  displayMode: SubtitleDisplayMode
  showOriginal: boolean
  realTimeTranslate: boolean
  cacheDuration: number
}

const SubtitleTranslateSettings: React.FC = () => {
  const { t } = useTranslation()

  // This page is still a product-facing prototype. Keep the state local and typed
  // until subtitle translation is backed by a real settings/storage module.
  const [subtitleSettings, setSubtitleSettings] =
    React.useState<SubtitleSettingsState>({
      enabled: true,
      autoDetectLanguage: true,
      autoTranslate: true,
      supportedPlatforms: {
        youtube: true,
        bilibili: true,
        netflix: false,
        prime: false,
      },
      speechToText: {
        enabled: true,
        language: "auto",
        accuracy: "high",
      },
      subtitleStyle: {
        fontSize: 16,
        fontColor: "#ffffff",
        backgroundColor: "rgba(0,0,0,0.8)",
        position: "bottom",
        fontFamily: "Arial",
      },
      displayMode: "overlay",
      showOriginal: true,
      realTimeTranslate: true,
      cacheDuration: 7,
    })

  const updateSetting = <K extends keyof SubtitleSettingsState>(
    key: K,
    value: SubtitleSettingsState[K],
  ) => {
    setSubtitleSettings((prev) => ({ ...prev, [key]: value }))
  }

  const updatePlatform = (platform: SubtitlePlatform, enabled: boolean) => {
    setSubtitleSettings((prev) => ({
      ...prev,
      supportedPlatforms: {
        ...prev.supportedPlatforms,
        [platform]: enabled,
      },
    }))
  }

  const updateSpeechSetting = <K extends keyof SubtitleSpeechToTextSettings>(
    key: K,
    value: SubtitleSpeechToTextSettings[K],
  ) => {
    setSubtitleSettings((prev) => ({
      ...prev,
      speechToText: {
        ...prev.speechToText,
        [key]: value,
      },
    }))
  }

  const updateStyleSetting = <K extends keyof SubtitleStyleSettings>(
    key: K,
    value: SubtitleStyleSettings[K],
  ) => {
    setSubtitleSettings((prev) => ({
      ...prev,
      subtitleStyle: {
        ...prev.subtitleStyle,
        [key]: value,
      },
    }))
  }

  return (
    <SettingsPageContainer
      title={t('subtitleTranslate.subtitleTranslation')}
      description={t(
        'subtitleTranslate.configureSubtitleTranslationSpeechToText',
      )}>
      <SettingsGroup title={t('common.basicSettings')} first>
        <SettingsItem
          label={t('subtitleTranslate.enableSubtitleTranslation')}
          description={t(
            'subtitleTranslate.turnOnSubtitleTranslationAndSpeech',
          )}>
          <Switch
            checked={subtitleSettings.enabled}
            onChange={(checked) => updateSetting("enabled", checked)}
          />
        </SettingsItem>
      </SettingsGroup>

      {subtitleSettings.enabled && (
        <>
          <SettingsGroup title={t('subtitleTranslate.supportedPlatforms')}>
            <SettingsItem
              label={t('subtitleTranslate.youtube')}
              description={t('subtitleTranslate.translateSubtitlesAutomaticallyOnYoutube')}>
              <Switch
                checked={subtitleSettings.supportedPlatforms.youtube}
                onChange={(checked) => updatePlatform("youtube", checked)}
              />
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.bilibili')}
              description={t(
                'subtitleTranslate.translateSubtitlesAutomaticallyOnBilibiliVideo',
              )}>
              <Switch
                checked={subtitleSettings.supportedPlatforms.bilibili}
                onChange={(checked) => updatePlatform("bilibili", checked)}
              />
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.netflix')}
              description={t(
                'subtitleTranslate.translateSubtitlesAutomaticallyOnNetflixVideo',
              )}>
              <Switch
                checked={subtitleSettings.supportedPlatforms.netflix}
                onChange={(checked) => updatePlatform("netflix", checked)}
              />
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.primeVideo')}
              description={t(
                'subtitleTranslate.translateSubtitlesAutomaticallyOnAmazonPrime',
              )}>
              <Switch
                checked={subtitleSettings.supportedPlatforms.prime}
                onChange={(checked) => updatePlatform("prime", checked)}
              />
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('nav.translationSettings')}>
            <SettingsItem
              label={t('subtitleTranslate.autoDetectLanguage')}
              description={t(
                'subtitleTranslate.detectTheSourceLanguageOfThe',
              )}>
              <Switch
                checked={subtitleSettings.autoDetectLanguage}
                onChange={(checked) =>
                  updateSetting("autoDetectLanguage", checked)
                }
              />
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.autoTranslate')}
              description={t(
                'subtitleTranslate.translateSubtitlesAsTheyAppearDuring',
              )}>
              <Switch
                checked={subtitleSettings.autoTranslate}
                onChange={(checked) => updateSetting("autoTranslate", checked)}
              />
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.realTimeTranslation')}
              description={t(
                'subtitleTranslate.translateEachSubtitleLineImmediatelyInstead',
              )}>
              <Switch
                checked={subtitleSettings.realTimeTranslate}
                onChange={(checked) =>
                  updateSetting("realTimeTranslate", checked)
                }
              />
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.displayMode')}
              description={t('subtitleTranslate.chooseHowTranslatedSubtitlesAreRendered')}>
              <Radio.Group
                value={subtitleSettings.displayMode}
                onChange={(event) =>
                  updateSetting("displayMode", event.target.value)
                }>
                <Radio value="overlay">{t('pdfTranslate.overlay')}</Radio>
                <Radio value="replace">{t('subtitleTranslate.replaceOriginal')}</Radio>
                <Radio value="dual">{t('subtitleTranslate.dualLanguage')}</Radio>
              </Radio.Group>
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.showOriginalText')}
              description={t(
                'subtitleTranslate.keepTheSourceSubtitleVisibleAlongside',
              )}>
              <Switch
                checked={subtitleSettings.showOriginal}
                onChange={(checked) => updateSetting("showOriginal", checked)}
                disabled={subtitleSettings.displayMode === "dual"}
              />
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('subtitleTranslate.speechRecognition')}>
            <SettingsItem
              label={t('subtitleTranslate.enableSpeechToText')}
              description={t(
                'subtitleTranslate.generateSubtitlesFromSpeechWhenThe',
              )}>
              <Switch
                checked={subtitleSettings.speechToText.enabled}
                onChange={(checked) =>
                  updateSpeechSetting("enabled", checked)
                }
              />
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.recognitionLanguage')}
              description={t(
                'subtitleTranslate.selectTheSourceLanguageUsedFor',
              )}>
              <Select
                value={subtitleSettings.speechToText.language}
                onChange={(value: SubtitleSpeechLanguage) =>
                  updateSpeechSetting("language", value)
                }
                style={{ width: 120 }}
                disabled={!subtitleSettings.speechToText.enabled}>
                <Option value="auto">{t('subtitleTranslate.autoDetect')}</Option>
                <Option value="zh-CN">{t('subtitleTranslate.chinese')}</Option>
                <Option value="en">{t('subtitleTranslate.english')}</Option>
                <Option value="ja">{t('subtitleTranslate.japanese')}</Option>
                <Option value="ko">{t('subtitleTranslate.korean')}</Option>
              </Select>
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.recognitionAccuracy')}
              description={t(
                'subtitleTranslate.balanceSpeedAndAccuracyForSpeech',
              )}>
              <Select
                value={subtitleSettings.speechToText.accuracy}
                onChange={(value: SubtitleSpeechAccuracy) =>
                  updateSpeechSetting("accuracy", value)
                }
                style={{ width: 120 }}
                disabled={!subtitleSettings.speechToText.enabled}>
                <Option value="fast">{t('subtitleTranslate.fast')}</Option>
                <Option value="balanced">{t('subtitleTranslate.balanced')}</Option>
                <Option value="high">{t('subtitleTranslate.highAccuracy')}</Option>
              </Select>
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('subtitleTranslate.subtitleStyle')}>
            <SettingsItem
              label={t('subtitleTranslate.fontSize')}
              description={t('subtitleTranslate.adjustTheSizeOfTranslatedSubtitles')}>
              <Slider
                min={12}
                max={32}
                value={subtitleSettings.subtitleStyle.fontSize}
                onChange={(value) => updateStyleSetting("fontSize", value)}
                style={{ width: 200 }}
              />
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.fontFamily')}
              description={t('subtitleTranslate.chooseTheSubtitleFontFamily')}>
              <Select
                value={subtitleSettings.subtitleStyle.fontFamily}
                onChange={(value: string) => updateStyleSetting("fontFamily", value)}
                style={{ width: 150 }}>
                <Option value="Arial">Arial</Option>
                <Option value="SimSun">{t('pdfTranslate.simsun')}</Option>
                <Option value="SimHei">{t('pdfTranslate.simhei')}</Option>
                <Option value="Microsoft YaHei">{t('pdfTranslate.microsoftYahei')}</Option>
              </Select>
            </SettingsItem>

            <SettingsItem
              label={t('subtitleTranslate.subtitlePosition')}
              description={t('subtitleTranslate.chooseWhereTranslatedSubtitlesAreShown')}>
              <Radio.Group
                value={subtitleSettings.subtitleStyle.position}
                onChange={(event) =>
                  updateStyleSetting("position", event.target.value)
                }>
                <Radio value="top">{t('subtitleTranslate.top')}</Radio>
                <Radio value="center">{t('subtitleTranslate.center')}</Radio>
                <Radio value="bottom">{t('subtitleTranslate.bottom')}</Radio>
              </Radio.Group>
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('subtitleTranslate.cacheSettings')}>
            <SettingsItem
              label={t('subtitleTranslate.cacheDuration')}
              description={t(
                'subtitleTranslate.cacheTranslatedSubtitleSegmentsToReduce',
              )}>
              <InputNumber
                min={0}
                max={30}
                value={subtitleSettings.cacheDuration}
                onChange={(value) => {
                  if (value !== null) {
                    updateSetting("cacheDuration", value)
                  }
                }}
                addonAfter={t('subtitleTranslate.days')}
                style={{ width: 120 }}
              />
            </SettingsItem>
          </SettingsGroup>

          <SettingsGroup title={t('subtitleTranslate.quickActions')}>
            <SettingsItem
              label={t('subtitleTranslate.commonActions')}
              description={t(
                'subtitleTranslate.placeholderActionsForTheUpcomingSubtitle',
              )}>
              <Space wrap>
                <Button
                  icon={<Icon name="reload" size={16} />}
                  disabled={!subtitleSettings.enabled}>
                  {t('subtitleTranslate.reDetectSubtitles')}
                </Button>
                <Button
                  icon={<Icon name="download" size={16} />}
                  disabled={!subtitleSettings.enabled}>
                  {t('subtitleTranslate.exportTranslatedSubtitles')}
                </Button>
                <Button
                  icon={<Icon name="settings" size={16} />}
                  disabled={!subtitleSettings.enabled}>
                  {t('subtitleTranslate.openStyleSettings')}
                </Button>
                <Button type="link" disabled={!subtitleSettings.enabled}>
                  {t('subtitleTranslate.viewTranslationHistory')}
                </Button>
              </Space>
            </SettingsItem>
          </SettingsGroup>
        </>
      )}
    </SettingsPageContainer>
  )
}

export default SubtitleTranslateSettings
