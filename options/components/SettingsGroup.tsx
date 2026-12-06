import React from 'react';
import { Typography, Divider } from 'antd';
import { useTheme } from '~lib/theme/theme';
import { settingsColors, settingsDesign } from '../styles/design';

const { Title } = Typography;

interface SettingsGroupProps {
  title?: string;
  children: React.ReactNode;
  first?: boolean;
}

const SettingsGroup: React.FC<SettingsGroupProps> = ({ 
  title, 
  children,
  first = false 
}) => {
  const { isDark } = useTheme();
  const colors = settingsColors(isDark);

  return (
    <div style={{ marginBottom: settingsDesign.spacing.section }}>
      {!first && (
        <Divider style={{ 
          margin: '40px 0 32px 0',
          borderColor: colors.border
        }} />
      )}
      
      {title && (
        <Title 
          level={4} 
          style={{ 
            margin: '0 0 24px 0',
            color: colors.text,
            fontWeight: 600,
            fontSize: settingsDesign.font.sectionTitle,
            lineHeight: settingsDesign.lineHeight.sectionTitle,
          }}
        >
          {title}
        </Title>
      )}
      
      {children}
    </div>
  );
};

export default SettingsGroup;
