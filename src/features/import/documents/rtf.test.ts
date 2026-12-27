import { describe, expect, it } from 'vitest';
import { rtfToText } from './rtf';

describe('rtfToText', () => {
  it('extracts paragraphs and decodes escapes while skipping metadata', () => {
    const rtf =
      "{\\rtf1\\ansi\\ansicpg1252{\\fonttbl{\\f0 Helvetica;}}{\\colortbl;\\red0\\green0\\blue0;}" +
      "{\\*\\generator Writer;}\\f0\\fs24 Hola, \\'e1rbol y \\u8364? euro.\\par\n" +
      "Segunda\\line l\\'ednea \\{llaves\\}\\par\\par {\\b negrita} fin\\emdash ok}";
    expect(rtfToText(rtf)).toBe('Hola, árbol y € euro.\n\nSegunda\nlínea {llaves}\n\nnegrita fin—ok');
  });

  it('keeps the visible text of links and other fields', () => {
    const rtf =
      '{\\rtf1 Visit {\\field{\\*\\fldinst HYPERLINK "https://example.com"}{\\fldrslt our site}} today.}';
    expect(rtfToText(rtf)).toBe('Visit our site today.');
  });

  it('reads an escaped line break as a paragraph, as TextEdit writes it', () => {
    expect(rtfToText('{\\rtf1\\ansi\\cocoartf2 Uno.\\\nDos.\\\n\\\nTres.}')).toBe('Uno.\n\nDos.\n\nTres.');
  });

  it('keeps nonbreaking hyphens and skips the first page header and footer', () => {
    expect(
      rtfToText('{\\rtf1 {\\headerf Encabezado\\par}{\\footerf Pie\\par}Teórico\\_práctico}')
    ).toBe('Teórico-práctico');
  });

  it('rejects text that is not RTF', () => {
    expect(() => rtfToText('plain text')).toThrow();
  });
});
