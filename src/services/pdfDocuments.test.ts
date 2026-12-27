import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readPdfText } from './pdfDocuments';

const pdfjs = vi.hoisted(() => ({
  closing: false,
  documentError: null as Error | null,
  destroyError: null as Error | null
}));

// Like PDF.js, a document cannot open while the shared worker is still closing the previous one.
vi.mock('pdfjs-dist/legacy/build/pdf.mjs', () => ({
  GlobalWorkerOptions: { workerPort: null },
  getDocument: () => {
    if (pdfjs.closing) throw new Error('PDFWorker.create - the worker is being destroyed.');
    const page = {
      getTextContent: async () => ({
        items: [{ str: 'Hello', transform: [1, 0, 0, 1, 0, 700], height: 12, hasEOL: false }]
      }),
      cleanup: () => undefined
    };
    return {
      promise: pdfjs.documentError
        ? Promise.reject(pdfjs.documentError)
        : Promise.resolve({ numPages: 1, getPage: async () => page }),
      destroy: async () => {
        pdfjs.closing = true;
        await new Promise((resolve) => setTimeout(resolve, 5));
        pdfjs.closing = false;
        if (pdfjs.destroyError) throw pdfjs.destroyError;
      }
    };
  }
}));

describe('readPdfText', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', class {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    pdfjs.documentError = null;
    pdfjs.destroyError = null;
  });

  it('reads several PDFs in a row through the shared worker', async () => {
    for (let index = 0; index < 3; index += 1) {
      await expect(readPdfText(new ArrayBuffer(8))).resolves.toBe('Hello');
    }
  });

  it('reads the next PDF after one that cannot be opened', async () => {
    pdfjs.documentError = new Error('Invalid PDF structure');
    await expect(readPdfText(new ArrayBuffer(8))).rejects.toThrow('The PDF could not be read');

    pdfjs.documentError = null;
    await expect(readPdfText(new ArrayBuffer(8))).resolves.toBe('Hello');
  });

  it('keeps the text when closing the document fails', async () => {
    pdfjs.destroyError = new Error('Worker was terminated');
    await expect(readPdfText(new ArrayBuffer(8))).resolves.toBe('Hello');
  });
});
