export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/&#(\d+);/g, (_match, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    });
}

function stripTagsLoop(input: string): string {
  let prev = input;
  for (let i = 0; i < 6; i++) {
    const next = prev.replace(/<\/?[a-zA-Z!/?][^>]*>/g, '');
    if (next === prev) break;
    prev = next;
  }
  return prev;
}

/**
 * Converts Safka CMS rich-text HTML snippets (e.g. <strong>, <br>, <div>, <ul><li><br></li></ul>)
 * into clean, readable plain Arabic/English text without leaking raw tags or entities.
 */
export function cleanSafkaRichText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  if (!raw.trim()) return '';

  let text = raw
    // Remove script/style blocks completely if ever present
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ');

  // Convert list items: keep real content as bullets, collapse empty <li><br></li> spacers
  text = text.replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, (_match, inner: string) => {
    const plainInner = decodeHtmlEntities(stripTagsLoop(inner.replace(/<br\s*\/?>/gi, ' '))).trim();
    return plainInner ? `\n• ${plainInner}\n` : '\n';
  });

  // Replace block boundaries and line breaks with newlines
  text = text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|h[1-6]|ul|ol|tr|blockquote|section|article|header|footer)>/gi, '\n')
    .replace(/<\/(?:td|th)>/gi, ' ');

  // Strip all remaining tags
  text = stripTagsLoop(text);

  // Decode HTML entities
  text = decodeHtmlEntities(text);

  // Normalize line spacing & remove duplicate empty spacer lines
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t\u00A0]+/g, ' ').trim());

  const compacted: string[] = [];
  let blankStreak = 0;

  for (const line of lines) {
    if (!line) {
      if (compacted.length > 0 && blankStreak === 0) {
        compacted.push('');
      }
      blankStreak++;
    } else {
      compacted.push(line);
      blankStreak = 0;
    }
  }

  while (compacted.length > 0 && compacted[compacted.length - 1] === '') {
    compacted.pop();
  }

  return compacted.join('\n');
}

const KNOWN_ARABIC_SECTION_HEADINGS = new Set([
  'المميزات',
  'المزايا',
  'مواصفات المنتج',
  'المواصفات',
  'المواصفات الفنية',
  'محتويات العبوة',
  'محتويات العلبة',
  'طريقة الاستخدام',
  'الاستخدامات',
  'كيفية الاستخدام',
  'الوصف',
  'تفاصيل المنتج',
  '📦 محتويات العبوة',
]);

export type DescriptionBlock =
  | { type: 'heading'; text: string }
  | { type: 'bullet'; text: string }
  | { type: 'paragraph'; text: string };

export function parseDescriptionBlocks(rawDescription: string): DescriptionBlock[] {
  const cleaned = cleanSafkaRichText(rawDescription);
  if (!cleaned) return [];

  const blocks: DescriptionBlock[] = [];
  const lines = cleaned.split('\n');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('• ') || line.startsWith('- ')) {
      const bulletText = line.slice(2).trim();
      if (bulletText) blocks.push({ type: 'bullet', text: bulletText });
      continue;
    }

    const normalizedHeading = line.replace(/[:：]+$/, '').trim();
    if (KNOWN_ARABIC_SECTION_HEADINGS.has(normalizedHeading)) {
      blocks.push({ type: 'heading', text: normalizedHeading });
      continue;
    }

    blocks.push({ type: 'paragraph', text: line });
  }

  return blocks;
}
