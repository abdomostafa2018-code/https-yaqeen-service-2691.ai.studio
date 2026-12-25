/**
 * Unified Yaqeen brand palette sampled directly from the new official logo:
 * - public/pwa-512x512.png        -> cream #F5F1E6, pine green #184534, champagne gold #D1BC94
 * - public/assets/aistudio/...png -> mosque mark emerald #084331
 */

export const YAQEEN_LOGO_URL = '/pwa-192x192.png?v=2';
export const YAQEEN_MARK_URL = '/assets/aistudio/1798094135503_624735d2.png';

export const YAQEEN_LOGO_COLORS = {
  cream: '#F5F1E6',
  creamSoft: '#FBF8F1',
  green: '#184534',
  greenMark: '#084331',
  greenDeep: '#0D2A20',
  greenNight: '#081D15',
  gold: '#D1BC94',
  goldStrong: '#9A7D43',
  goldLight: '#E8D8B5',
  ink: '#16241E',
  inkMuted: '#4A5952',
} as const;

export interface SaveCardThemePalette {
  mode: 'light' | 'dark';
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  glowGold: string;
  glowGreen: string;
  dotColor: string;
  borderOuter: string;
  borderInner: string;
  cornerAccent: string;
  panelBg: string;
  panelBorder: string;
  panelAltBg: string;
  panelAltBorder: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  titleColor: string;
  textColor: string;
  textMuted: string;
  accentText: string;
  dividerColor: string;
  dividerTransparent: string;
  logoRing: string;
  logoBg: string;
  footerLine: string;
  footerTagline: string;
  textShadow: string;
}

export const SAVE_CARD_THEMES: Record<'light' | 'dark', SaveCardThemePalette> = {
  light: {
    mode: 'light',
    bgStart: '#FBF8F1',
    bgMid: '#F5F1E6',
    bgEnd: '#ECE5D5',
    glowGold: 'rgba(209, 188, 148, 0.28)',
    glowGreen: 'rgba(24, 69, 52, 0.08)',
    dotColor: 'rgba(24, 69, 52, 0.055)',
    borderOuter: 'rgba(24, 69, 52, 0.50)',
    borderInner: 'rgba(154, 125, 67, 0.42)',
    cornerAccent: '#9A7D43',
    panelBg: 'rgba(255, 255, 255, 0.72)',
    panelBorder: 'rgba(24, 69, 52, 0.16)',
    panelAltBg: 'rgba(24, 69, 52, 0.055)',
    panelAltBorder: 'rgba(154, 125, 67, 0.32)',
    badgeBg: '#184534',
    badgeBorder: '#9A7D43',
    badgeText: '#F5F1E6',
    titleColor: '#184534',
    textColor: '#0F2B20',
    textMuted: '#4A5952',
    accentText: '#8C6E34',
    dividerColor: 'rgba(154, 125, 67, 0.72)',
    dividerTransparent: 'rgba(154, 125, 67, 0)',
    logoRing: '#9A7D43',
    logoBg: '#F5F1E6',
    footerLine: 'rgba(24, 69, 52, 0.18)',
    footerTagline: '#8C6E34',
    textShadow: 'rgba(255, 255, 255, 0.35)',
  },
  dark: {
    mode: 'dark',
    bgStart: '#081D15',
    bgMid: '#103326',
    bgEnd: '#184534',
    glowGold: 'rgba(209, 188, 148, 0.22)',
    glowGreen: 'rgba(8, 67, 49, 0.32)',
    dotColor: 'rgba(209, 188, 148, 0.055)',
    borderOuter: 'rgba(209, 188, 148, 0.62)',
    borderInner: 'rgba(209, 188, 148, 0.28)',
    cornerAccent: '#D1BC94',
    panelBg: 'rgba(245, 241, 230, 0.075)',
    panelBorder: 'rgba(209, 188, 148, 0.34)',
    panelAltBg: 'rgba(209, 188, 148, 0.13)',
    panelAltBorder: 'rgba(209, 188, 148, 0.50)',
    badgeBg: 'rgba(209, 188, 148, 0.16)',
    badgeBorder: 'rgba(209, 188, 148, 0.65)',
    badgeText: '#F5F1E6',
    titleColor: '#E8D8B5',
    textColor: '#FAF7F0',
    textMuted: 'rgba(245, 241, 230, 0.80)',
    accentText: '#D1BC94',
    dividerColor: 'rgba(209, 188, 148, 0.80)',
    dividerTransparent: 'rgba(209, 188, 148, 0)',
    logoRing: '#D1BC94',
    logoBg: '#F5F1E6',
    footerLine: 'rgba(209, 188, 148, 0.28)',
    footerTagline: 'rgba(232, 216, 181, 0.85)',
    textShadow: 'rgba(0, 0, 0, 0.38)',
  },
};

export function resolveActiveThemeMode(): 'light' | 'dark' {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

export function getSaveCardTheme(mode: 'light' | 'dark' | 'auto' = 'auto'): SaveCardThemePalette {
  const resolved = mode === 'auto' ? resolveActiveThemeMode() : mode;
  return SAVE_CARD_THEMES[resolved];
}
