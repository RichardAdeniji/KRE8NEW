/**
 * Normalize imported/entered job description text for display.
 */
export function normalizeDescription(text) {
  if (!text || typeof text !== 'string') return '';

  return text
    .replace(/\r\n/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Split description into paragraph blocks (double newlines).
 * Falls back to section-header detection for single-newline imports.
 */
export function splitDescriptionParagraphs(text) {
  const normalized = normalizeDescription(text);
  if (!normalized) return [];

  let blocks = normalized.split(/\n\n+/).map((block) => block.trim()).filter(Boolean);

  if (blocks.length === 1 && normalized.includes('\n')) {
    const lines = normalized.split('\n');
    const sections = [];
    let current = [];

    const isSectionHeader = (line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.length > 80) return false;
      if (/^[-•*]\s/.test(trimmed)) return false;
      return (
        /:$/.test(trimmed) ||
        /^(key\s+)?(responsibilities|requirements|qualifications|experience|remuneration|what we offer|job summary|about|description)/i.test(trimmed) ||
        (/^[A-Z]/.test(trimmed) && !/[.!?]$/.test(trimmed) && trimmed.split(/\s+/).length <= 8)
      );
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (isSectionHeader(trimmed) && current.length > 0) {
        sections.push(current.join('\n').trim());
        current = [trimmed];
      } else {
        current.push(trimmed);
      }
    }

    if (current.length) {
      sections.push(current.join('\n').trim());
    }

    if (sections.length > 1) {
      blocks = sections;
    }
  }

  return blocks;
}
