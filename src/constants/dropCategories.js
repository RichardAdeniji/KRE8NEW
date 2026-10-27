/** Shared Drop category presets for browse / feed filters. */

export const DROP_CATEGORY_PRESETS = [
  'Creative assets',
  'Video content',
  'Photos',
  'Tutorials',
  'Courses',
  'Music',
];

/** Default category when create/edit no longer collect category in the form. */
export const DROP_CATEGORY_DEFAULT = DROP_CATEGORY_PRESETS[0];

export const DROP_CATEGORIES = [...DROP_CATEGORY_PRESETS];

export const DROP_CATEGORY_FILTERS = ['All', ...DROP_CATEGORY_PRESETS];

export const DROP_CATEGORY_COLORS = {
  'Creative assets': '#EBE7E0',
  'Video content': '#31C58C',
  Photos: '#7EB8DA',
  Tutorials: '#9ADBB9',
  Courses: '#D3C8AE',
  Music: '#E2B34A',
};

export function isPresetCategory(value) {
  return DROP_CATEGORY_PRESETS.includes(value);
}
