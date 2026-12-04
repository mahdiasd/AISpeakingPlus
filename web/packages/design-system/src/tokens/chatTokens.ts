/**
 * 2026 Apple Liquid Glass chat design tokens, ported from the Compose `AppleChatTheme`.
 *
 * Exposes the exact accent palette (Royal Azure, Electric Indigo, Siri Cyan, Champagne
 * Gold, Apple Coral) plus theme-aware translucent glass surfaces and specular rims used
 * by the chat feature.
 */

export const ChatColor = {
  primaryAzure: '#0A84FF',
  primaryIndigo: '#5E5CE6',
  azureDeep: '#0066CC',
  indigoDeep: '#4845D2',
  siriViolet: '#5E5CE6',
  siriCyan: '#64D2FF',
  successCyan: '#64D2FF',
  successCyanDeep: '#0284C7',
  skyBlue: '#38BDF8',
  electricBlue: '#0066FF',
  coral: '#FF453A',
  coralDeep: '#D70015',
  amber: '#FFB236',
  peach: '#FF7A45',
} as const;

/** Theme-aware translucent glass surfaces, borders and accent shades. */
export interface ChatGlassPalette {
  readonly glassPanel: string;
  readonly glassPanelRaised: string;
  readonly glassPanelElevated: string;
  readonly bubbleAi: string;
  /** CSS box-shadow string combining the specular rim + ambient drop shadow. */
  readonly specularShadow: string;
  readonly specularBorder: string;
  readonly subtleBorder: string;
  readonly gold: string;
  readonly goldDeep: string;
  /** Royal Azure → Electric Indigo user-bubble gradient. */
  readonly userBubbleGradient: string;
  readonly userSpecularBorder: string;
  readonly aiBubbleBorder: string;
}

export const DARK_CHAT_PALETTE: ChatGlassPalette = {
  glassPanel: 'rgba(22, 24, 38, 0.85)',
  glassPanelRaised: 'rgba(32, 36, 56, 0.90)',
  glassPanelElevated: 'rgba(39, 43, 66, 0.95)',
  bubbleAi: 'rgba(29, 32, 48, 0.85)',
  specularShadow:
    '0 10px 30px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
  specularBorder: 'rgba(255, 255, 255, 0.22)',
  subtleBorder: 'rgba(255, 255, 255, 0.12)',
  gold: '#FFD60A',
  goldDeep: '#F59E0B',
  userBubbleGradient: 'linear-gradient(135deg, rgba(13, 110, 253, 0.80), rgba(79, 70, 229, 0.80))',
  userSpecularBorder: 'linear-gradient(180deg, rgba(147, 197, 253, 0.50), rgba(56, 189, 248, 0.15))',
  aiBubbleBorder: 'rgba(255, 255, 255, 0.16)',
};

export const LIGHT_CHAT_PALETTE: ChatGlassPalette = {
  glassPanel: 'rgba(255, 255, 255, 0.85)',
  glassPanelRaised: 'rgba(255, 255, 255, 0.90)',
  glassPanelElevated: 'rgba(248, 250, 252, 0.95)',
  bubbleAi: 'rgba(255, 255, 255, 0.85)',
  specularShadow: '0 8px 26px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.88)',
  specularBorder: 'rgba(15, 23, 42, 0.14)',
  subtleBorder: 'rgba(15, 23, 42, 0.08)',
  gold: '#B45309',
  goldDeep: '#92400E',
  userBubbleGradient: 'linear-gradient(135deg, rgba(10, 132, 255, 0.86), rgba(94, 92, 230, 0.86))',
  userSpecularBorder: 'linear-gradient(180deg, rgba(255, 255, 255, 0.60), rgba(10, 132, 255, 0.20))',
  aiBubbleBorder: 'rgba(15, 23, 42, 0.10)',
};

/** Returns the chat glass palette for the active theme. */
export function resolveChatPalette(isDark: boolean): ChatGlassPalette {
  return isDark ? DARK_CHAT_PALETTE : LIGHT_CHAT_PALETTE;
}
