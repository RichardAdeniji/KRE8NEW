/** Shared Drop category presets for create / edit / browse / feed. */

export const DROP_CATEGORY_PRESETS = [
  'Creative assets',
  'Video content',
  'Photos',
  'Tutorials',
  'Courses',
  'Music',
];

export const DROP_CATEGORY_OTHER = 'Other';

/** All preset values that can be stored as category (not including free-text Other). */
export const DROP_CATEGORIES = [...DROP_CATEGORY_PRESETS, DROP_CATEGORY_OTHER];

export const DROP_CATEGORY_FILTERS = ['All', ...DROP_CATEGORY_PRESETS];

export const DROP_CATEGORY_COLORS = {
  'Creative assets': '#EBE7E0',
  'Video content': '#31C58C',
  Photos: '#7EB8DA',
  Tutorials: '#9ADBB9',
  Courses: '#D3C8AE',
  Music: '#E2B34A',
  Other: '#C7E9D5',
};

/** Optional extra fields shown on create by category. */
export const CATEGORY_EXTRA_FIELDS = {
  'Creative assets': [
    { key: 'assetType', label: 'Asset type', placeholder: 'e.g. LUT pack, templates, mockups' },
    { key: 'fileFormats', label: 'Formats included', placeholder: 'e.g. .cube, PSD, AI' },
  ],
  'Video content': [
    { key: 'runtime', label: 'Runtime', placeholder: 'e.g. 12 min' },
    { key: 'resolution', label: 'Resolution', placeholder: 'e.g. 4K, 1080p' },
  ],
  Photos: [
    { key: 'shotCount', label: 'Number of photos', placeholder: 'e.g. 12' },
    { key: 'style', label: 'Style / theme', placeholder: 'e.g. editorial, street, product' },
  ],
  Tutorials: [
    { key: 'level', label: 'Level', placeholder: 'e.g. Beginner, Intermediate' },
    { key: 'tools', label: 'Tools used', placeholder: 'e.g. Premiere, CapCut' },
  ],
  Courses: [
    { key: 'level', label: 'Level', placeholder: 'e.g. Beginner' },
    { key: 'modules', label: 'Modules / lessons', placeholder: 'e.g. 8 lessons' },
  ],
  Music: [
    { key: 'genre', label: 'Genre', placeholder: 'e.g. Afrobeats, ambient' },
    { key: 'bpm', label: 'BPM (optional)', placeholder: 'e.g. 110' },
  ],
};

export function isPresetCategory(value) {
  return DROP_CATEGORY_PRESETS.includes(value);
}

/** Resolve select + optional custom Other text → stored category string. */
export function resolveDropCategory(preset, customOther = '') {
  if (preset === DROP_CATEGORY_OTHER) {
    const custom = String(customOther || '').trim();
    return custom || DROP_CATEGORY_OTHER;
  }
  return preset || DROP_CATEGORY_PRESETS[0];
}

/** Split stored category into preset select value + custom Other text. */
export function splitDropCategory(stored) {
  if (!stored) {
    return { preset: DROP_CATEGORY_PRESETS[0], customOther: '' };
  }
  if (isPresetCategory(stored)) {
    return { preset: stored, customOther: '' };
  }
  if (stored === DROP_CATEGORY_OTHER) {
    return { preset: DROP_CATEGORY_OTHER, customOther: '' };
  }
  return { preset: DROP_CATEGORY_OTHER, customOther: stored };
}

/** Append filled category extras into description for storage (API is string-only). */
export function appendCategoryExtras(description, preset, extras = {}) {
  const fields = CATEGORY_EXTRA_FIELDS[preset] || [];
  const lines = fields
    .map((f) => {
      const v = String(extras[f.key] || '').trim();
      return v ? `${f.label}: ${v}` : null;
    })
    .filter(Boolean);
  if (!lines.length) return description;
  const base = String(description || '').trim();
  const block = lines.join('\n');
  return base ? `${base}\n\n—\n${block}` : block;
}
