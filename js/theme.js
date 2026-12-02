// Colour schemes. Each device keeps its own choice, separately for light and dark mode:
// a ready-made scheme plus any colours changed by hand.

export const PRESETS = {
  tidemark: {
    name: 'Tidemark',
    light: { bg: '#EEF3F4', surface: '#FFFFFF', ink: '#12252E', muted: '#566A74', line: '#D3DEE1', accent: '#0B6B78', menu: '#0A3F4A', over: '#B3301F', soon: '#8F5A06', done: '#2A7A52' },
    dark: { bg: '#0E1A21', surface: '#16262F', ink: '#E6EEF0', muted: '#94A8B1', line: '#273B46', accent: '#58C3D0', menu: '#0A141A', over: '#FF8D80', soon: '#F0B656', done: '#6FCB9A' },
  },
  forest: {
    name: 'Forest',
    light: { bg: '#EFF3F0', surface: '#FDFEFE', ink: '#122B18', muted: '#526B58', line: '#D3DED6', accent: '#2E6B3C', menu: '#1C3B26', over: '#B3301F', soon: '#8F5A06', done: '#2A7A52' },
    dark: { bg: '#111A14', surface: '#1B281F', ink: '#E8EEEA', muted: '#98AEA0', line: '#2C3F32', accent: '#7FCB8E', menu: '#0A130D', over: '#FF8D80', soon: '#F0B656', done: '#6FCB9A' },
  },
  ocean: {
    name: 'Ocean',
    light: { bg: '#EDF0F4', surface: '#FDFEFE', ink: '#121B2B', muted: '#525B6B', line: '#D0D6E1', accent: '#2C5BB0', menu: '#1A2B52', over: '#B3301F', soon: '#8F5A06', done: '#2A7A52' },
    dark: { bg: '#0F131D', surface: '#181D2B', ink: '#E8E9EE', muted: '#989FAE', line: '#283043', accent: '#8DB2F6', menu: '#090E1B', over: '#FF8D80', soon: '#F0B656', done: '#6FCB9A' },
  },
  plum: {
    name: 'Plum',
    light: { bg: '#F2EEF3', surface: '#FEFDFE', ink: '#25122B', muted: '#64526B', line: '#DCD3DF', accent: '#7A3E9D', menu: '#3A1E4B', over: '#B3301F', soon: '#8F5A06', done: '#2A7A52' },
    dark: { bg: '#18111A', surface: '#241B28', ink: '#ECE8EE', muted: '#A998AE', line: '#3A2C3F', accent: '#CDA4EC', menu: '#110A17', over: '#FF8D80', soon: '#F0B656', done: '#6FCB9A' },
  },
  ember: {
    name: 'Ember',
    light: { bg: '#F4F0EE', surface: '#FEFEFD', ink: '#2B1B12', muted: '#6B5B52', line: '#E0D7D1', accent: '#A8431A', menu: '#47200F', over: '#B3301F', soon: '#8F5A06', done: '#2A7A52' },
    dark: { bg: '#1A1411', surface: '#281F1B', ink: '#EEEAE8', muted: '#AEA098', line: '#3F322C', accent: '#F39C6E', menu: '#160C08', over: '#FF8D80', soon: '#F0B656', done: '#6FCB9A' },
  },
  rose: {
    name: 'Rose',
    light: { bg: '#F4EEF0', surface: '#FEFDFE', ink: '#2B121A', muted: '#6B525A', line: '#E0D2D6', accent: '#A3305B', menu: '#4A1428', over: '#B3301F', soon: '#8F5A06', done: '#2A7A52' },
    dark: { bg: '#1A1114', surface: '#271B1F', ink: '#EEE8EA', muted: '#AE98A0', line: '#3E2D33', accent: '#F294B6', menu: '#170A10', over: '#FF8D80', soon: '#F0B656', done: '#6FCB9A' },
  },
  graphite: {
    name: 'Graphite',
    light: { bg: '#F0F1F2', surface: '#FFFFFF', ink: '#121F2B', muted: '#525E6B', line: '#D7D9DB', accent: '#3A4048', menu: '#23272C', over: '#B3301F', soon: '#8F5A06', done: '#2A7A52' },
    dark: { bg: '#141617', surface: '#1F2123', ink: '#E8EBEE', muted: '#98A3AE', line: '#333638', accent: '#D3D8DE', menu: '#0B0C0E', over: '#FF8D80', soon: '#F0B656', done: '#6FCB9A' },
  },
};

// The colours you can change, in the order Settings lists them.
export const COLOR_KEYS = [
  ['bg', 'Background'], ['surface', 'Panels and cards'], ['ink', 'Text'], ['muted', 'Secondary text'],
  ['line', 'Lines and borders'], ['accent', 'Accent (buttons, selection)'], ['menu', 'Side menu'],
  ['over', 'Overdue'], ['soon', 'Due soon'], ['done', 'Completed'],
];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
// a with a share of b mixed in
export const mix = (a, b, share) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * share)); };
function luminance(hex) {
  const [r, g, b] = rgb(hex).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
// Black-ish or white, whichever reads better on this colour.
const onColor = (hex) => (contrast(hex, '#FFFFFF') >= contrast(hex, '#0B1418') ? '#FFFFFF' : '#0B1418');

export const isHex = (v) => /^#[0-9a-fA-F]{6}$/.test(v || '');

// Your own schemes look like the ready-made ones: { id: 'own:…', name, light: {…}, dark: {…} }.
export const isOwn = (id) => typeof id === 'string' && id.startsWith('own:');

// Keeps only well-formed own schemes, filling any missing colour from Tidemark.
export function cleanOwn(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((s) => s && isOwn(s.id)).map((s) => ({
    id: s.id,
    name: String(s.name || 'My scheme').slice(0, 40),
    light: { ...PRESETS.tidemark.light, ...Object.fromEntries(Object.entries(s.light || {}).filter(([k, v]) => k in PRESETS.tidemark.light && isHex(v))) },
    dark: { ...PRESETS.tidemark.dark, ...Object.fromEntries(Object.entries(s.dark || {}).filter(([k, v]) => k in PRESETS.tidemark.dark && isHex(v))) },
  }));
}

// The colours in use for one mode: a ready-made or own scheme, plus single colours changed by hand
// (only ready-made schemes have those; own schemes are changed directly).
export function scheme(choice, mode, own = []) {
  const mine = own.find((s) => s.id === choice?.preset);
  if (mine) return { ...PRESETS.tidemark[mode], ...mine[mode] };
  const preset = PRESETS[choice?.preset] || PRESETS.tidemark;
  const custom = Object.fromEntries(Object.entries(choice?.custom || {}).filter(([k, v]) => isHex(v) && k in preset[mode]));
  return { ...preset[mode], ...custom };
}

// Every CSS colour the app uses, worked out from the ten you can change.
export function cssVars(c) {
  const menuInk = onColor(c.menu);
  return {
    '--bg': c.bg, '--surface': c.surface, '--ink': c.ink, '--muted': c.muted, '--line': c.line,
    '--tide': c.accent, '--tide-ink': onColor(c.accent), '--tide-soft': mix(c.surface, c.accent, 0.16),
    '--deep': c.menu, '--deep-ink': menuInk, '--deep-muted': mix(menuInk, c.menu, 0.4),
    '--deep-line': mix(c.menu, menuInk, 0.16), '--deep-hover': mix(c.menu, menuInk, 0.09),
    '--over': c.over, '--soon': c.soon, '--done': c.done, '--done-ink': onColor(c.done),
  };
}

// Readability warnings for a scheme (WCAG asks for 4.5 : 1 for normal text).
export function warnings(c) {
  const pairs = [
    ['ink', 'bg', 'Text on the background'], ['ink', 'surface', 'Text on panels'], ['muted', 'bg', 'Secondary text on the background'],
    ['muted', 'surface', 'Secondary text on panels'], ['accent', 'surface', 'Accent on panels'],
    ['over', 'surface', 'Overdue on panels'], ['soon', 'surface', 'Due soon on panels'], ['done', 'bg', 'Completed on the background'],
  ];
  return pairs.filter(([a, b]) => contrast(c[a], c[b]) < 4.5).map(([, , label]) => label);
}
