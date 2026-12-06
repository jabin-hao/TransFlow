import React from 'react';
import { Card, Typography } from 'antd';
import { useTheme } from '~lib/theme/theme';
import { settingsColors, settingsDesign } from '../styles/design';

const { Title } = Typography;

interface SettingsPageContainerProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

const SettingsPageContainer: React.FC<SettingsPageContainerProps> = ({ 
  title, 
  description, 
  children 
}) => {
  const { isDark } = useTheme();
  const colors = settingsColors(isDark);

  return (
    <div style={{ 
      padding: `${settingsDesign.spacing.pageY}px ${settingsDesign.spacing.pageX}px`,
      background: colors.page,
      minHeight: '100vh'
    }}>
      {/* 页面标题区域 */}
      <div style={{ 
        marginBottom: 32,
        paddingBottom: 24,
        borderBottom: `2px solid ${colors.border}`
      }}>
        <Title 
          level={2} 
          style={{ 
            margin: 0,
            marginBottom: description ? 8 : 0,
            color: colors.text,
            fontWeight: 600,
            fontSize: settingsDesign.font.pageTitle,
            lineHeight: settingsDesign.lineHeight.pageTitle,
          }}
        >
          {title}
        </Title>
        {description && (
          <div style={{ 
            color: colors.secondary,
            fontSize: settingsDesign.font.body,
            lineHeight: settingsDesign.lineHeight.description
          }}>
            {description}
          </div>
        )}
      </div>

      {/* 内容卡片 */}
      <Card
        style={{
          background: colors.surface,
          border: `1px solid ${colors.border}`,
          borderRadius: settingsDesign.radius.card,
          boxShadow: isDark 
            ? '0 4px 12px rgba(0, 0, 0, 0.3)' 
            : '0 4px 12px rgba(0, 0, 0, 0.08)',
        }}
        styles={{
          body: { 
            padding: `${settingsDesign.spacing.pageY}px ${settingsDesign.spacing.pageX}px`,
            fontSize: settingsDesign.font.body,
            lineHeight: settingsDesign.lineHeight.body
          }
        }}
      >
        {children}
      </Card>
    </div>
  );
};

export default SettingsPageContainer;
