import type { Script } from '../../types';
import { scriptExcerpt } from './excerpt';
import { estimateSpokenWords } from '../prompter/pace';

export type ScriptLibraryEntry = {
  script: Script;
  excerpt: string;
  words: number;
  searchText: string;
};

/** File names from macOS can store "ó" as "o" plus an accent; typed text does not. */
function searchable(text: string): string {
  return text.normalize('NFC').toLowerCase();
}

export function buildScriptLibraryIndex(scripts: readonly Script[]): ScriptLibraryEntry[] {
  return scripts.map((script) => ({
    script,
    excerpt: scriptExcerpt(script.content) || 'Empty',
    words: estimateSpokenWords(script.content, script.format),
    searchText: searchable(`${script.title}\n${script.content}`)
  }));
}

export function filterScriptLibraryIndex(
  entries: readonly ScriptLibraryEntry[],
  query: string
): readonly ScriptLibraryEntry[] {
  const normalizedQuery = searchable(query.trim());
  if (!normalizedQuery) return entries;
  return entries.filter(({ searchText }) => searchText.includes(normalizedQuery));
}
