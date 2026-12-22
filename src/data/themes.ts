/** Theme order matters: the saved choice is an index into this list. Colors live in styles/global.css. */
export const themes = [
  { id: 'nebula', name: 'Nebula Violet', swatch: 'linear-gradient(135deg, #93c5fd, #c084fc)' },
  { id: 'stardust', name: 'Golden Stardust', swatch: 'linear-gradient(135deg, #fcd34d, #fb923c)' },
  { id: 'supernova', name: 'Supernova Rose', swatch: 'linear-gradient(135deg, #f0abfc, #fb7185)' },
] as const;

export const THEME_STORAGE_KEY = 'dileep_cosmos_theme_idx';
