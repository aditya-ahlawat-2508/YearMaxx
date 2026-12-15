export type Theme = { id: string; name: string; mood: string; dark: boolean; bg: string; accent: string; text: string; free: boolean }

const FREE = new Set(['Blush Peony', 'Monochrome Paper', 'Midnight Ink', 'Sage Garden'])

const rows: [string, string, string, string, string, string][] = [
  ['Blush Peony', 'Soft, romantic', 'Light', '#FFF5F7', '#D6336C', '#3B1F2B'],
  ['Oat Latte', 'Warm neutral', 'Light', '#F7F1E8', '#A47551', '#3A2E25'],
  ['Sage Garden', 'Calm, natural', 'Light', '#F1F5EE', '#5B8C5A', '#24331F'],
  ['Lavender Haze', 'Dreamy', 'Light', '#F5F2FF', '#7C5CFA', '#2A2347'],
  ['Sky Linen', 'Fresh, airy', 'Light', '#F2F8FC', '#3B82C4', '#1D3248'],
  ['Butter Cream', 'Sunny, gentle', 'Light', '#FFFAEB', '#B07F00', '#43361A'],
  ['Peach Fuzz', 'Cosy, warm', 'Light', '#FFF1EA', '#D9603A', '#4A2A20'],
  ['Mint Fresh', 'Clean, healthy', 'Light', '#EFFAF6', '#178A66', '#173B31'],
  ['Rose Quartz', 'Quiet, elegant', 'Light', '#FBF4F4', '#B4606B', '#3D2A2D'],
  ['Monochrome Paper', 'Minimal, editorial', 'Light', '#FAFAFA', '#111111', '#1A1A1A'],
  ['Terracotta Sun', 'Earthy', 'Light', '#FBF0E8', '#C4562B', '#3B2418'],
  ['Coastal Blue', 'Serene', 'Light', '#EEF6F8', '#2A8C9E', '#17353B'],
  ['Berry Sorbet', 'Bold, playful', 'Light', '#FFF0F6', '#C2185B', '#3A1626'],
  ['Matcha Cream', 'Soft, botanical', 'Light', '#F4F7EA', '#6A8A22', '#2C3418'],
  ['Dusty Mauve', 'Muted, refined', 'Light', '#F6EFF3', '#9B5E7E', '#35232D'],
  ['Cloud Grey', 'Neutral, focused', 'Light', '#F3F4F6', '#4B5563', '#1F2937'],
  ['Midnight Ink', 'Deep, calm', 'Dark', '#0F1222', '#8B9DFF', '#E8EAF6'],
  ['Plum Velvet', 'Rich, luxe', 'Dark', '#1E1020', '#E58FD1', '#F6E8F4'],
  ['Forest Night', 'Grounded', 'Dark', '#0F1A14', '#6FCF97', '#E6F2EA'],
  ['Espresso', 'Warm, cosy', 'Dark', '#1C1511', '#D9A066', '#F3E8DC'],
  ['Graphite', 'Neutral, sharp', 'Dark', '#121212', '#BDBDBD', '#EDEDED'],
  ['Neon Tokyo', 'Electric', 'Dark', '#0B0B1A', '#00E5FF', '#EAF6FF'],
  ['Burgundy Noir', 'Dramatic', 'Dark', '#240A14', '#F2A6B8', '#FBE9EE'],
  ['Deep Ocean', 'Cool, immersive', 'Dark', '#07202B', '#4FD1C5', '#E3F4F6'],
  ['Amber Terminal', 'Retro', 'Dark', '#14110A', '#FFB000', '#FFF1CC'],
  ['Aurora', 'Luminous', 'Dark', '#0E1526', '#7EE7C7', '#E9F1FF'],
  ['Rosewood', 'Warm, moody', 'Dark', '#2A1618', '#E8928A', '#FBEAE7'],
  ['Slate Blue', 'Professional', 'Dark', '#161B26', '#6EA8FE', '#E4EAF5'],
  ['Olive Dusk', 'Muted, earthy', 'Dark', '#1A1C12', '#B5C260', '#EEF0DC'],
  ['Lavender Night', 'Soft, nocturnal', 'Dark', '#1A1626', '#B79CFF', '#EFEAFB'],
  ['Sunset Dusk', 'Vivid, warm', 'Dark', '#1F1230', '#FF7A59', '#FFF0E6'],
  ['Obsidian Gold', 'Premium', 'Dark', '#0C0C0C', '#D4AF37', '#F4EBD0'],
]

export const THEMES: Theme[] = rows.map(([name, mood, mode, bg, accent, text]) => ({
  id: name.toLowerCase().replace(/ /g, '-'),
  name,
  mood,
  dark: mode === 'Dark',
  bg,
  accent,
  text,
  free: FREE.has(name),
}))
