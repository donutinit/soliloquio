import { describe, expect, it } from 'vitest';
import { markdownToBlocks } from '../../markdown/flatten';
import { htmlToMarkdown } from './html';
import { runsToMarkdown, type TextRun } from './markup';

const plain = (text: string): TextRun => ({ text, strong: false, emphasis: false });
const strong = (text: string): TextRun => ({ text, strong: true, emphasis: false });
const emphasis = (text: string): TextRun => ({ text, strong: false, emphasis: true });

/** What the reader shows for a document made of these runs. */
const readerText = (runs: TextRun[]) =>
  markdownToBlocks(runsToMarkdown(runs)).map((block) => ('text' in block ? block.text : block.type));

describe('runsToMarkdown', () => {
  it('moves punctuation that touches a word out of the emphasis', () => {
    expect(runsToMarkdown([strong('Nota:'), plain('hola')])).toBe('**Nota**:hola');
    expect(runsToMarkdown([plain('dice'), emphasis('«hola»')])).toBe('dice«*hola»*');
    expect(runsToMarkdown([plain('Hola'), strong(', '), plain('mundo')])).toBe('Hola, mundo');
  });

  it('keeps punctuation inside the emphasis when Markdown can read it', () => {
    expect(runsToMarkdown([plain('Oye, '), strong('¿qué?'), plain(' Nada.')])).toBe(
      'Oye, **¿qué?** Nada.'
    );
  });

  it('never leaves the markers on screen', () => {
    expect(readerText([strong('Uno\n\nDos')])).toEqual(['Uno', 'Dos']);
    const pieces = ['uno', ', ', '¿dos?', 'tres*'];
    const marks = [plain, strong, emphasis, (text: string) => ({ text, strong: true, emphasis: true })];
    for (const first of pieces) {
      for (const second of pieces) {
        for (const third of pieces) {
          for (let kind = 0; kind < 64; kind += 1) {
            const runs = [first, second, third].map((text, index) =>
              marks[(kind >> (index * 2)) & 3](text)
            );
            const expected = `${first}${second}${third}`.replace(/\s+/g, ' ').trim();
            expect(readerText(runs).join('')).toBe(expected);
          }
        }
      }
    }
  });
});

describe('htmlToMarkdown emphasis', () => {
  it('reads bold text that ends in punctuation right before a word', () => {
    expect(markdownToBlocks(htmlToMarkdown('<p><strong>Nota:</strong>hola</p>'))).toEqual([
      { type: 'text', text: 'Nota:hola', runs: [{ text: 'Nota', strong: true }, { text: ':hola' }] }
    ]);
  });
});
