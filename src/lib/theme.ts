import { THEMES, type Theme } from './themeData'
import { contrast, mix, shiftHue, textOn } from './color'

export { THEMES }
export type { Theme }

export type FontPair = 'editorial' | 'rounded' | 'clean'
export type Density = 'comfortable' | 'compact'

export const FONT_PAIRS: Record<FontPair, { label: string; heading: string; body: string }> = {
  editorial: {
    label: 'Editorial serif',
    heading: "'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
    body: "'Iowan Old Style', 'Palatino Linotype', Georgia, serif",
  },
  rounded: {
    label: 'Soft rounded sans',
    heading: "ui-rounded, 'Nunito', 'Quicksand', system-ui, sans-serif",
    body: "ui-rounded, 'Nunito', 'Quicksand', system-ui, sans-serif",
  },
  clean: {
    label: 'Clean sans',
    heading: "Inter, 'Segoe UI', system-ui, sans-serif",
    body: "Inter, 'Segoe UI', system-ui, sans-serif",
  },
}

export const findTheme = (id: string): Theme => THEMES.find((t) => t.id === id) ?? THEMES[0]

// Every token a screen may use, derived from the theme's three hex values.
export const themeTokens = (t: Theme): Record<string, string> => {
  const { bg, text, accent, dark } = t
  const surface = dark ? mix(bg, '#ffffff', 0.06) : mix(bg, '#ffffff', 0.65)
  const accent2 = shiftHue(accent, 40)
  // Chart colours keep the accent's feel but spread around the wheel.
  const chartL = dark ? 0.04 : -0.02
  const charts = [0, 50, 100, 160, 220, 280].map((deg, i) => (i === 0 ? accent : shiftHue(accent, deg, chartL, 0)))
  const status = (hex: string) => (dark ? mix(hex, '#ffffff', 0.25) : mix(hex, '#000000', 0.1))
  return {
    '--bg': bg,
    '--surface': surface,
    '--surface-2': mix(surface, text, 0.05),
    '--text': text,
    '--muted': mix(text, bg, dark ? 0.35 : 0.42),
    '--border': mix(bg, text, dark ? 0.16 : 0.13),
    '--accent': accent,
    '--accent-soft': mix(bg, accent, dark ? 0.2 : 0.14),
    '--accent-2': accent2,
    '--on-accent': textOn(accent),
    '--success': status('#2e9e5b'),
    '--warning': status('#d99a1c'),
    '--danger': status('#d64550'),
    '--chart-1': charts[0],
    '--chart-2': charts[1],
    '--chart-3': charts[2],
    '--chart-4': charts[3],
    '--chart-5': charts[4],
    '--chart-6': charts[5],
    '--radius': t.id === 'monochrome-paper' || t.id === 'graphite' ? '6px' : '16px',
    '--shadow': dark ? '0 6px 24px rgba(0,0,0,0.35)' : `0 6px 24px ${mix(bg, text, 0.18)}`,
  }
}

export const applyTheme = (t: Theme, font: FontPair, density: Density) => {
  const root = document.documentElement
  for (const [k, v] of Object.entries(themeTokens(t))) root.style.setProperty(k, v)
  root.style.setProperty('--font-head', FONT_PAIRS[font].heading)
  root.style.setProperty('--font-body', FONT_PAIRS[font].body)
  root.dataset.density = density
  root.dataset.mode = t.dark ? 'dark' : 'light'
  root.style.colorScheme = t.dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg)
}

// Used by tests and the settings screen to show the contrast the plan promised.
export const accentContrast = (t: Theme) => contrast(t.accent, t.bg)
export const textContrast = (t: Theme) => contrast(t.text, t.bg)
