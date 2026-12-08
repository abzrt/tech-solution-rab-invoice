export function buildDefaultTechSolutionLogo(accentColor = '#1e3a8a'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${accentColor}"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect x="6" y="6" width="148" height="148" rx="28" fill="url(#bg)"/>
  <rect x="14" y="14" width="132" height="132" rx="22" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
  <path d="M38 48 H122 M80 48 V114" stroke="#ffffff" stroke-width="12" stroke-linecap="round"/>
  <path d="M98 76 C98 67, 118 67, 118 77 C118 88, 96 89, 96 101 C96 111, 118 112, 120 102" fill="none" stroke="#38bdf8" stroke-width="9" stroke-linecap="round"/>
  <circle cx="46" cy="104" r="6" fill="#38bdf8"/>
  <circle cx="62" cy="104" r="4" fill="rgba(255,255,255,0.75)"/>
  <path d="M46 82 V98 M46 82 H62" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const PDF_THEME_PRESETS = [
  { name: 'Corporate Navy (Default)', color: '#1e3a8a' },
  { name: 'Tech Blue', color: '#0369a1' },
  { name: 'Emerald Green', color: '#047857' },
  { name: 'Charcoal Slate', color: '#1e293b' },
  { name: 'Executive Maroon', color: '#991b1b' },
  { name: 'Indigo Modern', color: '#4338ca' },
];
