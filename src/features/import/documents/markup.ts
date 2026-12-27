const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00a0',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  laquo: '«',
  raquo: '»',
  iexcl: '¡',
  iquest: '¿',
  copy: '©',
  reg: '®',
  trade: '™',
  deg: '°',
  bull: '•',
  middot: '·',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  Aacute: 'Á',
  Eacute: 'É',
  Iacute: 'Í',
  Oacute: 'Ó',
  Uacute: 'Ú',
  ntilde: 'ñ',
  Ntilde: 'Ñ',
  uuml: 'ü',
  Uuml: 'Ü',
  agrave: 'à',
  egrave: 'è',
  ccedil: 'ç'
};

function codePointToString(code: number): string {
  return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
}

/** Decodes XML/HTML character references; unknown named entities stay as written. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X'
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10);
      return codePointToString(code) || match;
    }
    return NAMED_ENTITIES[body] ?? match;
  });
}

/** Value of one attribute inside an XML start tag, entity-decoded. */
export function attribute(tag: string, name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`\\s${escaped}\\s*=\\s*("([^"]*)"|'([^']*)')`).exec(tag);
  if (!match) return null;
  return decodeEntities(match[2] ?? match[3] ?? '');
}

/**
 * Escapes text that must stay literal inside the Markdown a document becomes:
 * inline markers are backslash-escaped, and a line that would start a heading,
 * note, list, or pause keeps its first character literal.
 */
export function escapeMarkdown(text: string): string {
  return text
    .replace(/[\\`*_[\]<>|~]/g, '\\$&')
    .replace(/^(\s*)([#+=-])/gm, '$1\\$2')
    .replace(/^(\s*\d+)([.)])/gm, '$1\\$2');
}

/**
 * Moves text boxes out of the paragraph they are anchored to, right after it.
 * Their own paragraphs would otherwise end the outer one early and lose the
 * rest of its text.
 */
export function hoistTextBoxes(xml: string, textBox: RegExp, paragraph: RegExp): string {
  const boxes: string[] = [];
  const marked = xml.replace(textBox, (box) => `\uE000${boxes.push(box) - 1}\uE000`);
  if (boxes.length === 0) return xml;
  const boxAt = (index: string) => boxes[Number(index)] ?? '';
  return marked
    .replace(paragraph, (whole) => {
      let anchored = '';
      const own = whole.replace(/\uE000(\d+)\uE000/g, (_mark, index: string) => {
        anchored += boxAt(index);
        return '';
      });
      return own + anchored;
    })
    .replace(/\uE000(\d+)\uE000/g, (_mark, index: string) => boxAt(index));
}

export type TextRun = { text: string; strong: boolean; emphasis: boolean };

/** Serializes runs of literal text as Markdown, merging runs with equal marks. */
export function runsToMarkdown(runs: readonly TextRun[]): string {
  const merged: TextRun[] = [];
  for (const run of runs) {
    if (!run.text) continue;
    const previous = merged[merged.length - 1];
    if (previous && previous.strong === run.strong && previous.emphasis === run.emphasis) {
      previous.text += run.text;
    } else {
      merged.push({ ...run });
    }
  }
  return emphasizeRuns(merged.map((run) => ({ ...run, text: escapeMarkdown(run.text) })));
}

const PUNCTUATION = /[\p{P}\p{S}]/u;
const LEADING_PUNCTUATION = /^(?:\s|\\[\p{P}\p{S}]|(?!\\)[\p{P}\p{S}])+/u;
const TRAILING_PUNCTUATION = /(?:\s|\\[\p{P}\p{S}]|(?!\\)[\p{P}\p{S}])+$/u;

/** Whether Markdown sees a word, not a space or punctuation, beside a marker. */
function isWordCharacter(char: string): boolean {
  return char !== '' && !/\s/.test(char) && !PUNCTUATION.test(char);
}

/**
 * Wraps already escaped runs in `**`/`*`. Markdown only reads the markers as
 * emphasis when they hug the text, so edge spaces stay outside, a blank line
 * splits the emphasis, and punctuation that touches a word on the other side
 * (`**Note:**go`) moves out instead of leaving literal asterisks on screen.
 */
export function emphasizeRuns(runs: readonly TextRun[]): string {
  return runs
    .map((run, index) => {
      if (!run.strong && !run.emphasis) return run.text;
      const previous = runs[index - 1];
      // `***a****b*` has no valid reading: italics glued to bold italics stay plain.
      if (!run.strong && previous?.strong && previous.emphasis && /\S$/.test(previous.text) && /^\S/.test(run.text)) {
        return run.text;
      }
      const marker = run.strong && run.emphasis ? '***' : run.strong ? '**' : '*';
      const before = previous?.text.slice(-1) ?? '';
      const after = runs[index + 1]?.text.charAt(0) ?? '';
      const pieces = run.text.split(/(\n\s*\n)/);
      return pieces
        .map((piece, position) => {
          const lead = /^\s*/.exec(piece)?.[0] ?? '';
          let body = piece.slice(lead.length).trimEnd();
          let trail = piece.slice(lead.length + body.length);
          let open = lead;
          if (!open && position === 0 && isWordCharacter(before)) {
            open = LEADING_PUNCTUATION.exec(body)?.[0] ?? '';
            body = body.slice(open.length);
          }
          if (!trail && position === pieces.length - 1 && isWordCharacter(after)) {
            trail = TRAILING_PUNCTUATION.exec(body)?.[0] ?? '';
            body = body.slice(0, body.length - trail.length);
          }
          return body ? `${open}${marker}${body}${marker}${trail}` : open + trail;
        })
        .join('');
    })
    .join('');
}

/** Joins paragraphs with blank lines, dropping empty ones and collapsing inner whitespace. */
export function joinParagraphs(paragraphs: readonly string[]): string {
  return paragraphs
    .map((paragraph) => paragraph.replace(/[ \t\u00a0]+/g, ' ').replace(/ *\n */g, '\n').trim())
    .filter(Boolean)
    .join('\n\n');
}
