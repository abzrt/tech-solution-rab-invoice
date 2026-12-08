import { OFFICIAL_TECH_SOLUTION_LOGO } from '../assets/officialLogo';

export function buildDefaultTechSolutionLogo(_accentColor = '#1e3a8a'): string {
  return OFFICIAL_TECH_SOLUTION_LOGO;
}

export const PDF_THEME_PRESETS = [
  { name: 'TECH SOLUTION Navy (Default)', color: '#1e3a8a' },
  { name: 'Cyber Cyan Blue', color: '#0369a1' },
  { name: 'Deep Indigo Violet', color: '#3730a3' },
  { name: 'Emerald Green', color: '#047857' },
  { name: 'Charcoal Slate', color: '#1e293b' },
  { name: 'Executive Maroon', color: '#991b1b' },
];
