import { describe, expect, it } from 'vitest'
import { THEMES, accentContrast, textContrast, themeTokens } from '../theme'
import { contrast } from '../color'

describe('themes', () => {
  it('has 32 themes, 16 light and 16 dark, with 4 free', () => {
    expect(THEMES).toHaveLength(32)
    expect(THEMES.filter((t) => t.dark)).toHaveLength(16)
    expect(THEMES.filter((t) => t.free).map((t) => t.name).sort()).toEqual(['Blush Peony', 'Midnight Ink', 'Monochrome Paper', 'Sage Garden'])
  })
  it('keeps text and accent readable on every background', () => {
    for (const t of THEMES) {
      expect(textContrast(t), t.name).toBeGreaterThanOrEqual(11)
      expect(accentContrast(t), t.name).toBeGreaterThanOrEqual(3.2)
    }
  })
  it('keeps button text readable on the accent and muted text readable on the background', () => {
    for (const t of THEMES) {
      const tokens = themeTokens(t)
      expect(contrast(tokens['--on-accent'], t.accent), t.name).toBeGreaterThanOrEqual(3)
      expect(contrast(tokens['--muted'], t.bg), t.name).toBeGreaterThanOrEqual(3)
    }
  })
})
