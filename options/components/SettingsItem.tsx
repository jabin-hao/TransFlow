import React from 'react';
import { Typography } from 'antd';
import { useTheme } from '~lib/theme/theme';
import { settingsColors, settingsDesign } from '../styles/design';

const { Text } = Typography;

interface SettingsItemProps {
  label: string;
  description?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

const SettingsItem: React.FC<SettingsItemProps> = ({ 
  label, 
  description, 
  children,
  style 
}) => {
  const { isDark } = useTheme();
  const colors = settingsColors(isDark);

  return (
    <div style={{ 
      marginBottom: settingsDesign.spacing.item,
      ...style 
    }}>
      <div style={{ 
        display: 'flex',
        alignItems: 'flex-start',
        gap: settingsDesign.spacing.fieldGap,
        flexWrap: 'wrap'
      }}>
        {/* 标签区域 */}
        <div style={{ 
          width: settingsDesign.spacing.labelWidth,
          paddingTop: 4,
          flexShrink: 0
        }}>
          <Text style={{ 
            fontSize: settingsDesign.font.label,
            lineHeight: settingsDesign.lineHeight.label,
            fontWeight: 600,
            color: colors.text,
            display: 'block',
            marginBottom: description ? 4 : 0
          }}>
            {label}
          </Text>
          {description && (
            <Text style={{ 
              fontSize: settingsDesign.font.description,
              color: colors.secondary,
              lineHeight: settingsDesign.lineHeight.description,
              wordBreak: 'break-word'
            }}>
              {description}
            </Text>
          )}
        </div>

        {/* 控件区域 */}
        <div style={{ 
          flex: 1,
          minWidth: 0
        }}>
          {children}
        </div>
      </div>
    </div>
  );
};

export default SettingsItem;
