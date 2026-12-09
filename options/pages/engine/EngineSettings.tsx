import React, { useMemo, useState } from 'react';
import {
  App,
  AutoComplete,
  Button,
  Card,
  Collapse,
  Divider,
  Form,
  Input,
  Modal,
  Segmented,
  Select,
  Space,
  Switch,
  Tag,
} from 'antd';
import { useTranslation } from 'react-i18next';

import BrandBadgeIcon from '~lib/components/BrandBadgeIcon';
import EngineOptionLabel from '~lib/components/EngineOptionLabel';
import ProviderBrandIcon from '~lib/components/ProviderBrandIcon';
import { customTranslate, listLlmModels } from '~background/translate/custom';
import { getLocalizedLangLabel, LANGUAGES } from '~lib/constants/languages';
import { CUSTOM_ENGINE_PROVIDER_OPTIONS, DEFAULT_CUSTOM_API_HEADERS, DEFAULT_LLM_PROMPT, getProviderOption, LLM_ENGINE_TEMPLATES } from '~lib/constants/customEngines';
import { TRANSLATE_ENGINES, TTS_ENGINES } from '~lib/constants/engines';
import type { CustomEngine, CustomEngineProvider, TTSEngineType } from '~lib/constants/types';
import { useEngineSettings, useLanguageSettings, useSpeechSettings } from '~lib/settings/settings';
import { useTheme } from '~lib/theme/theme';
import { settingsColors, settingsDesign } from '../../styles/design';
import SettingsGroup from '../../components/SettingsGroup';
import SettingsItem from '../../components/SettingsItem';
import SettingsPageContainer from '../../components/SettingsPageContainer';

type EngineFormValues = Omit<CustomEngine, 'id' | 'enabled' | 'headers'> & {
  headers: string;
};

const normalizeCustomEngine = (engine: CustomEngine): CustomEngine => ({
  ...engine,
  provider: engine.provider || (engine.type === 'llm' ? 'openai' : 'custom-api'),
  headers: engine.headers || {},
});

const parseHeadersInput = (headersText: string) => JSON.parse(headersText || '{}') as Record<string, string>;

const buildCustomEnginePayload = (
  values: EngineFormValues,
  editingEngine: CustomEngine | null
): CustomEngine => ({
  id: editingEngine?.id || `custom_${Date.now()}`,
  name: values.name.trim(),
  type: values.type,
  provider: values.type === 'api' ? 'custom-api' : values.provider,
  apiUrl: values.apiUrl.trim(),
  apiKey: values.apiKey?.trim() || '',
  model: values.type === 'llm' ? values.model?.trim() || '' : '',
  prompt: values.type === 'llm' ? values.prompt?.trim() || DEFAULT_LLM_PROMPT : '',
  headers: parseHeadersInput(values.headers),
  enabled: editingEngine?.enabled ?? true,
});

const renderProviderLabel = (provider: CustomEngineProvider) => {
  const option = getProviderOption(provider);

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <ProviderBrandIcon provider={provider} size={16} />
      <span>{option.label}</span>
    </span>
  );
};

const EngineSettings: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { message } = App.useApp();
  const { isDark } = useTheme();
  const colors = settingsColors(isDark);
  const {
    engineSettings,
    setDefaultEngine,
    addCustomEngine,
    removeCustomEngine,
    updateCustomEngine,
    setCustomEngineEnabled,
  } = useEngineSettings();
  const { languageSettings } = useLanguageSettings();
  const { speechSettings, setEngine: setSpeechEngine } = useSpeechSettings();

  const [engineModalVisible, setEngineModalVisible] = useState(false);
  const [editingEngine, setEditingEngine] = useState<CustomEngine | null>(null);
  const [testingEngine, setTestingEngine] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [availableModels, setAvailableModels] = useState<
    Awaited<ReturnType<typeof listLlmModels>>
  >([]);
  const [testText, setTestText] = useState('Hello world');
  const [testResult, setTestResult] = useState('');
  const [testTargetLang, setTestTargetLang] = useState(languageSettings.textTarget || 'zh-CN');
  const [form] = Form.useForm<EngineFormValues>();

  const engine = engineSettings.default;
  const customEngines = useMemo(
    () => engineSettings.customEngines.map(normalizeCustomEngine),
    [engineSettings.customEngines]
  );

  const translateEngineOptions = useMemo(
    () => [
      ...TRANSLATE_ENGINES,
      ...customEngines
        .filter((customEngine) => customEngine.enabled)
        .map((customEngine) => ({
          value: customEngine.id,
          label: customEngine.name,
          provider: customEngine.provider,
        })),
    ],
    [customEngines]
  );

  const closeModal = () => {
    setEngineModalVisible(false);
    setEditingEngine(null);
    setTestingEngine(false);
    setLoadingModels(false);
    setAvailableModels([]);
    setTestResult('');
    setTestText('Hello world');
    setTestTargetLang(languageSettings.textTarget || 'zh-CN');
    form.resetFields();
  };

  const openCreateModal = (template?: (typeof LLM_ENGINE_TEMPLATES)[number]) => {
    setEditingEngine(null);
    setAvailableModels([]);
    form.setFieldsValue(
      template
        ? {
          name: template.name,
          type: template.type,
          provider: template.provider,
          apiUrl: template.apiUrl,
          model: template.model,
          prompt: template.prompt,
          apiKey: '',
          headers: JSON.stringify(template.headers, null, 2),
        }
        : {
          name: '',
          type: 'api',
          provider: 'custom-api',
          apiUrl: '',
          apiKey: '',
          model: '',
          prompt: DEFAULT_LLM_PROMPT,
          headers: JSON.stringify(DEFAULT_CUSTOM_API_HEADERS, null, 2),
        }
    );
    setEngineModalVisible(true);
  };

  const openEditModal = (customEngine: CustomEngine) => {
    const normalized = normalizeCustomEngine(customEngine);
    setEditingEngine(normalized);
    setAvailableModels([]);
    form.setFieldsValue({
      ...normalized,
      headers: JSON.stringify(normalized.headers || {}, null, 2),
    });
    setEngineModalVisible(true);
  };

  const handleTypeChange = (nextType: 'api' | 'llm') => {
    setAvailableModels([]);
    if (nextType === 'api') {
      form.setFieldsValue({
        type: 'api',
        provider: 'custom-api',
        model: '',
        prompt: '',
      });
      return;
    }

    const defaultTemplate = LLM_ENGINE_TEMPLATES[0];
    form.setFieldsValue({
      type: 'llm',
      provider: defaultTemplate.provider,
      apiUrl: defaultTemplate.apiUrl,
      model: defaultTemplate.model,
      prompt: defaultTemplate.prompt,
      headers: JSON.stringify(defaultTemplate.headers, null, 2),
    });
  };

  const handleProviderChange = (provider: CustomEngineProvider) => {
    setAvailableModels([]);
    const template = LLM_ENGINE_TEMPLATES.find((item) => item.provider === provider);
    if (!template) {
      return;
    }

    form.setFieldsValue({
      provider,
      apiUrl: template.apiUrl,
      model: template.model,
      prompt: form.getFieldValue('prompt') || template.prompt,
      headers: JSON.stringify(template.headers, null, 2),
    });
  };

  const handleRefreshModels = async () => {
    const values = form.getFieldsValue(true);
    if (values.type !== 'llm') {
      return;
    }

    if (!values.apiUrl?.trim()) {
      message.error(t('engine.pleaseEnterAnApiUrl'));
      return;
    }

    let headers: Record<string, string>;
    try {
      headers = parseHeadersInput(values.headers);
    } catch {
      message.error(t('engine.pleaseProvideValidJsonHeaders'));
      return;
    }

    setLoadingModels(true);
    try {
      const models = await listLlmModels({
        id: editingEngine?.id || 'model-discovery',
        name: values.name?.trim() || 'Model discovery',
        type: 'llm',
        provider: values.provider,
        apiUrl: values.apiUrl.trim(),
        apiKey: values.apiKey?.trim() || '',
        model: typeof values.model === 'string' ? values.model.trim() : '',
        prompt: values.prompt?.trim() || DEFAULT_LLM_PROMPT,
        headers,
        enabled: true,
      });

      setAvailableModels(models);
      if (models.length > 0) {
        message.success(t('engine.loadedModels', { count: models.length }));
      } else {
        message.info(t('engine.noModelsReturned'));
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : '';
      message.error(
        detail
          ? t('engine.failedToLoadModels', { error: detail })
          : t('engine.failedToLoadModels2')
      );
    } finally {
      setLoadingModels(false);
    }
  };

  const handleSaveEngine = async () => {
    try {
      const values = await form.validateFields();
      let nextEngine: CustomEngine;

      try {
        nextEngine = buildCustomEnginePayload(values, editingEngine);
      } catch {
        message.error(t('engine.pleaseProvideValidJsonHeaders'));
        return;
      }

      if (editingEngine) {
        await updateCustomEngine(editingEngine.id, nextEngine);
        message.success(t('engine.engineUpdated'));
      } else {
        await addCustomEngine(nextEngine);
        message.success(t('engine.engineAdded'));
      }

      closeModal();
    } catch {
      return;
    }
  };

  const handleTestEngine = async () => {
    try {
      const values = await form.validateFields();
      let nextEngine: CustomEngine;

      try {
        nextEngine = buildCustomEnginePayload(values, editingEngine);
      } catch {
        message.error(t('engine.pleaseProvideValidJsonHeaders'));
        return;
      }

      if (!testText.trim()) {
        message.error(t('engine.pleaseEnterTextToTest'));
        return;
      }

      setTestingEngine(true);
      setTestResult('');

      const translatedText = await customTranslate(
        testText.trim(),
        'en',
        testTargetLang,
        normalizeCustomEngine(nextEngine)
      );

      setTestResult(translatedText);
      message.success(t('engine.testTranslationSucceeded'));
    } catch (error) {
      console.error('Custom engine test failed:', error);
      setTestResult('');
      message.error(error instanceof Error ? error.message : t('engine.testTranslationFailed'));
    } finally {
      setTestingEngine(false);
    }
  };

  const handleDeleteEngine = async (engineId: string) => {
    await removeCustomEngine(engineId);
    if (engine === engineId) {
      await setDefaultEngine('google');
    }
    message.success(t('engine.engineDeleted'));
  };

  return (
    <SettingsPageContainer
      title={t('nav.engineSettings')}
      description={t('engine.configureTranslationAndSpeechEngines')}
    >
      <SettingsGroup title={t('common.translationEngine')} first>
        <SettingsItem
          label={t('engine.defaultTranslationEngine')}
          description={t('engine.chooseTheDefaultProviderForTranslation')}
        >
          <Select
            value={engine}
            onChange={(value) => void setDefaultEngine(value)}
            style={{ width: 280, maxWidth: '100%' }}
            options={translateEngineOptions.map((option) => ({
              value: option.value,
              label:
                'provider' in option ? (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <ProviderBrandIcon provider={option.provider} size={16} />
                    <span>{option.label}</span>
                  </span>
                ) : (
                  <EngineOptionLabel
                    value={option.value}
                    label={option.label}
                    icon={option.icon}
                  />
                ),
            }))}
          />
        </SettingsItem>

        <Divider style={{ margin: '8px 0 20px' }} />

        <SettingsItem
          label={t('engine.configuredEngines')}
          description={t('engine.manageCustomTranslationProviders')}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {customEngines.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  color: colors.secondary,
                  fontSize: settingsDesign.font.description,
                  padding: '20px 0',
                }}
              >
                {t('engine.noCustomEnginesYet')}
              </div>
            ) : (
              customEngines.map((customEngine) => (
                <Card
                  key={customEngine.id}
                  size="small"
                  style={{
                    background: colors.subtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: settingsDesign.radius.panel,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 16,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <ProviderBrandIcon provider={customEngine.provider} size={18} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: settingsDesign.font.label, color: colors.text }}>
                            {customEngine.name}
                          </div>
                          <div
                            style={{
                              fontSize: settingsDesign.font.hint,
                              color: colors.secondary,
                              display: 'flex',
                              gap: 8,
                              flexWrap: 'wrap',
                              marginTop: 4,
                            }}
                          >
                            <Tag color={customEngine.type === 'llm' ? 'purple' : 'blue'}>
                              {customEngine.type === 'llm' ? t('engine.llm') : t('engine.customApi')}
                            </Tag>
                            <Tag>{getProviderOption(customEngine.provider).label}</Tag>
                            {customEngine.model ? <Tag>{customEngine.model}</Tag> : null}
                            {!customEngine.model ? <span>{customEngine.apiUrl}</span> : null}
                          </div>
                        </div>
                      </div>
                    </div>

                    <Space size={8}>
                      <Switch
                        size="small"
                        checked={customEngine.enabled}
                        onChange={(checked) => void setCustomEngineEnabled(customEngine.id, checked)}
                      />
                      <Button
                        size="small"
                        onClick={() => openEditModal(customEngine)}
                      >
                        {t('engine.editEngine')}
                      </Button>
                      <Button
                        size="small"
                        danger
                        onClick={() => void handleDeleteEngine(customEngine.id)}
                      >
                        {t('common.delete')}
                      </Button>
                    </Space>
                  </div>
                </Card>
              ))
            )}
          </div>
        </SettingsItem>

        <SettingsItem
          label={t('engine.addEngine')}
          description={t('engine.supportCustomApisAndLlmBased')}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Divider style={{ margin: '8px 0' }}>{t('engine.quickAddTemplates')}</Divider>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {LLM_ENGINE_TEMPLATES.map((template) => (
                <Button
                  key={template.name}
                  size="small"
                  onClick={() => openCreateModal(template)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <ProviderBrandIcon provider={template.provider} size={14} />
                  {template.name}
                </Button>
              ))}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <Button
                type="primary"
                onClick={() => openCreateModal()}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {t('engine.addCustomEngine')}
              </Button>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: settingsDesign.radius.panel,
                border: `1px solid ${colors.border}`,
                background: colors.subtle,
                color: colors.text,
              }}
            >
              <div style={{ fontSize: settingsDesign.font.hint, lineHeight: settingsDesign.lineHeight.hint, fontWeight: 600, marginBottom: 4 }}>
                {t('engine.customApiProtocol')}
              </div>
              <div style={{ fontSize: settingsDesign.font.hint, lineHeight: settingsDesign.lineHeight.hint, color: colors.secondary }}>
                {t(
                  'engine.theCustomApiWillReceiveA',
                )}
              </div>
            </div>

            <div
              style={{
                padding: '10px 14px',
                borderRadius: settingsDesign.radius.panel,
                border: `1px solid ${isDark ? '#1d39c4' : '#adc6ff'}`,
                background: isDark ? '#111d2c' : '#f0f5ff',
                color: colors.text,
              }}
            >
              <div style={{ fontSize: settingsDesign.font.hint, lineHeight: settingsDesign.lineHeight.hint, fontWeight: 600, marginBottom: 4 }}>
                {t('engine.builtInLlmAdapters')}
              </div>
              <div style={{ fontSize: settingsDesign.font.hint, lineHeight: settingsDesign.lineHeight.hint, color: colors.secondary }}>
                {t(
                  'engine.openaiUsesTheResponsesApiCompatible',
                )}
              </div>
            </div>
          </div>
        </SettingsItem>
      </SettingsGroup>

      <SettingsGroup title={t('common.speechEngine')}>
        <SettingsItem
          label={t('engine.speechSynthesisEngine')}
          description={t('common.speechEngineDesc')}
        >
          <Segmented
            value={speechSettings.engine || 'google'}
            onChange={async (value) => {
              await setSpeechEngine(value as TTSEngineType);
              message.success(t('common.speechEngineUpdated'));
            }}
            options={TTS_ENGINES.map((engineOption) => ({
              label: (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <BrandBadgeIcon brand={engineOption.value} size={15} />
                  <span>{engineOption.label}</span>
                </span>
              ),
              value: engineOption.value,
            }))}
          />
        </SettingsItem>
      </SettingsGroup>

      <Modal
        title={editingEngine ? t('engine.editEngine') : t('engine.addEngine')}
        open={engineModalVisible}
        onCancel={closeModal}
        width={720}
        footer={[
          <Button key="cancel" onClick={closeModal}>
            {t('common.cancel')}
          </Button>,
          <Button key="save" type="primary" onClick={() => void handleSaveEngine()}>
            {t('common.save')}
          </Button>,
        ]}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ type: 'api', provider: 'custom-api' }}
          onValuesChange={(changedValues) => {
            if ('apiUrl' in changedValues || 'apiKey' in changedValues) {
              setAvailableModels([]);
            }
          }}
        >
          <Form.Item
            name="name"
            label={t('engine.engineName')}
            rules={[{ required: true, message: t('engine.pleaseEnterAnEngineName') }]}
          >
            <Input placeholder={t('engine.exampleMyTranslationApi')} />
          </Form.Item>

          <Form.Item name="type" label={t('engine.engineType')} rules={[{ required: true }]}>
            <Segmented
              options={[
                { label: t('engine.customApi'), value: 'api' },
                { label: t('engine.llm'), value: 'llm' },
              ]}
              onChange={(value) => handleTypeChange(value as 'api' | 'llm')}
            />
          </Form.Item>

          <Form.Item dependencies={['type']} noStyle>
            {({ getFieldValue }) =>
              getFieldValue('type') === 'llm' ? (
                <>
                  <Form.Item
                    name="provider"
                    label={t('engine.provider')}
                    rules={[{ required: true, message: t('engine.pleaseChooseAProvider') }]}
                  >
                    <Select
                      options={CUSTOM_ENGINE_PROVIDER_OPTIONS.filter(
                        (item) => item.value !== 'custom-api'
                      ).map((item) => ({
                        value: item.value,
                        label: renderProviderLabel(item.value),
                      }))}
                      onChange={(value) => handleProviderChange(value as CustomEngineProvider)}
                    />
                  </Form.Item>
                </>
              ) : null
            }
          </Form.Item>

          <Form.Item
            name="apiUrl"
            label={t('engine.apiUrl')}
            rules={[{ required: true, message: t('engine.pleaseEnterAnApiUrl') }]}
          >
            <Input placeholder="https://api.example.com/translate" />
          </Form.Item>

          <Form.Item
            name="apiKey"
            label={t('engine.apiKey')}
            extra={t('engine.ifYouLeaveCustomAuthorizationHeaders')}
          >
            <Input.Password placeholder={t('engine.enterApiKey')} />
          </Form.Item>

          <Form.Item dependencies={['type']} noStyle>
            {({ getFieldValue }) =>
              getFieldValue('type') === 'llm' ? (
                <>
                  <Form.Item
                    label={t('engine.modelName')}
                    required
                    extra={t('engine.refreshTheListForModelsAvailable')}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      <Form.Item
                        name="model"
                        noStyle
                        rules={[{ required: true, message: t('engine.pleaseEnterAModelName') }]}
                      >
                        <AutoComplete
                          style={{ flex: 1, minWidth: 220 }}
                          options={availableModels.map(({ id, label }) => ({ value: id, label }))}
                          optionFilterProp="label"
                          placeholder={t('engine.enterOrRefreshModelId')}
                        />
                      </Form.Item>
                      <Button
                        onClick={() => void handleRefreshModels()}
                        loading={loadingModels}
                      >
                        {t('engine.refreshModels')}
                      </Button>
                    </div>
                  </Form.Item>

                  <Form.Item
                    name="prompt"
                    label={t('engine.translationPrompt')}
                    rules={[{ required: true, message: t('engine.pleaseEnterAPrompt') }]}
                    extra={t('engine.usePlaceholdersAnd')}
                  >
                    <Input.TextArea rows={4} placeholder={DEFAULT_LLM_PROMPT} />
                  </Form.Item>
                </>
              ) : null
            }
          </Form.Item>

          <Form.Item
            name="headers"
            label={t('engine.headersJson')}
            extra={t('engine.optionalCustomHeadersForTheUpstream')}
          >
            <Input.TextArea
              rows={4}
              placeholder={'{\n  "Content-Type": "application/json"\n}'}
            />
          </Form.Item>

          <Collapse
            ghost
            style={{ marginBottom: 16 }}
            items={[
              {
                key: 'test-translation',
                label: t('engine.testTranslation'),
                children: (
                  <div style={{ paddingTop: 4 }}>
                    <Form.Item
                      label={t('engine.targetLanguage')}
                      extra={t('engine.theTestRequestUsesTheCurrent')}
                    >
                      <Select
                        value={testTargetLang}
                        onChange={setTestTargetLang}
                        options={LANGUAGES.map((language) => ({
                          value: language.code,
                          label: getLocalizedLangLabel(language.code, i18n.language),
                        }))}
                        showSearch
                        optionFilterProp="label"
                      />
                    </Form.Item>

                    <Form.Item label={t('engine.testText')}>
                      <Input.TextArea
                        rows={3}
                        value={testText}
                        onChange={(event) => setTestText(event.target.value)}
                        placeholder="Hello world"
                      />
                    </Form.Item>

                    <div style={{ marginBottom: 12 }}>
                      <Button
                        onClick={() => void handleTestEngine()}
                        loading={testingEngine}
                      >
                        {t('engine.testTranslation')}
                      </Button>
                    </div>

                    {testResult ? (
                      <div
                        style={{
                          marginBottom: 8,
                          padding: '12px 14px',
                          borderRadius: settingsDesign.radius.panel,
                          border: `1px solid ${isDark ? '#274916' : '#b7eb8f'}`,
                          background: isDark ? '#162312' : '#f6ffed',
                        }}
                      >
                        <div style={{ fontSize: settingsDesign.font.hint, fontWeight: 600, marginBottom: 6, color: isDark ? '#b7eb8f' : '#389e0d' }}>
                          {t('engine.testResult')}
                        </div>
                        <div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: colors.text }}>{testResult}</div>
                      </div>
                    ) : null}
                  </div>
                ),
              },
            ]}
          />
        </Form>
      </Modal>
    </SettingsPageContainer>
  );
};

export default EngineSettings;
