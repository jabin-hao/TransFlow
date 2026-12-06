export const settingsDesign = {
  font: {
    pageTitle: 28,
    sectionTitle: 18,
    label: 14,
    body: 14,
    description: 13,
    hint: 12,
  },
  lineHeight: {
    pageTitle: 1.3,
    sectionTitle: 1.4,
    label: 1.5,
    body: 1.6,
    description: 1.5,
    hint: 1.5,
  },
  spacing: { pageX: 40, pageY: 32, section: 40, item: 32, fieldGap: 24, labelWidth: 240 },
  radius: { card: 12, panel: 8 },
  colors: {
    dark: { page: '#141414', surface: '#1f1f1f', subtle: '#262626', border: '#424242', text: '#ffffff', secondary: '#a6a6a6' },
    light: { page: '#f5f5f5', surface: '#ffffff', subtle: '#fafafa', border: '#e8e8e8', text: '#1f1f1f', secondary: '#666666' },
  },
} as const;

export const settingsColors = (isDark: boolean) =>
  isDark ? settingsDesign.colors.dark : settingsDesign.colors.light;
