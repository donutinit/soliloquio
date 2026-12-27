import { decodeEntities, emphasizeRuns, escapeMarkdown, joinParagraphs, type TextRun } from './markup';

const DROPPED_ELEMENTS = /<(script|style|head|noscript|template|svg|iframe|object)\b[\s\S]*?<\/\1\s*>/gi;
const BLOCK_BOUNDARY =
  /<\/?(p|div|section|article|header|footer|main|aside|blockquote|li|ul|ol|table|tr|td|th|pre|figure|figcaption|dd|dt|dl|hr)\b[^>]*>/gi;

const STRONG_MARK = '\uE001';
const EMPHASIS_MARK = '\uE002';

/** Splits text at its bold and italic marks; a mark without its pair is ignored. */
function markedRuns(text: string): TextRun[] {
  const runs: TextRun[] = [];
  const pieces = text.split(/([\uE001\uE002])/);
  let strongLeft = pieces.filter((piece) => piece === STRONG_MARK).length;
  let emphasisLeft = pieces.filter((piece) => piece === EMPHASIS_MARK).length;
  let strong = false;
  let emphasis = false;
  for (const piece of pieces) {
    if (piece === STRONG_MARK) {
      strongLeft -= 1;
      strong = !strong && strongLeft > 0;
    } else if (piece === EMPHASIS_MARK) {
      emphasisLeft -= 1;
      emphasis = !emphasis && emphasisLeft > 0;
    } else if (piece) {
      const previous = runs[runs.length - 1];
      if (previous && previous.strong === strong && previous.emphasis === emphasis) {
        previous.text += piece;
      } else {
        runs.push({ text: piece, strong, emphasis });
      }
    }
  }
  return runs;
}

/**
 * Converts an HTML document to Markdown text: headings keep their level,
 * bold/italic survive, block elements separate paragraphs, and everything
 * else (scripts, styles, attributes, links) is reduced to its visible text.
 * Nothing is rendered or executed.
 */
export function htmlToMarkdown(html: string): string {
  const PLACEHOLDER = '\uE000';
  const HEADING = '\uE003';
  const marked = html
    // Private-use characters mark structure below; the source never keeps its own.
    .replace(/[\uE000-\uE003]/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(DROPPED_ELEMENTS, '')
    .replace(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi, (_match, level: string, inner: string) => {
      const text = decodeEntities(inner.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
      return text
        ? `${PLACEHOLDER}${HEADING}${'#'.repeat(Number(level))} ${escapeMarkdown(text)}${PLACEHOLDER}`
        : '';
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(BLOCK_BOUNDARY, PLACEHOLDER)
    .replace(/<(strong|b)\b[^>]*>/gi, STRONG_MARK)
    .replace(/<\/(strong|b)\s*>/gi, STRONG_MARK)
    .replace(/<(em|i)\b[^>]*>/gi, EMPHASIS_MARK)
    .replace(/<\/(em|i)\s*>/gi, EMPHASIS_MARK)
    .replace(/<[^>]+>/g, '');

  const paragraphs = marked.split(PLACEHOLDER).map((chunk) => {
    if (chunk.startsWith(HEADING)) return chunk.slice(HEADING.length);
    const text = decodeEntities(chunk).replace(/[ \t\r\n]+/g, ' ');
    return emphasizeRuns(markedRuns(escapeMarkdown(text)));
  });
  return joinParagraphs(paragraphs);
}
