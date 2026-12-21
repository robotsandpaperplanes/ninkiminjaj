import type { SearchResult } from './index';

const normalize = (value: string) => value.toLocaleLowerCase('ru').replaceAll('ё', 'е');
export const searchTerms = (query: string) => normalize(query).trim().split(/\s+/).filter(Boolean);

export function prepareSearch(results: readonly SearchResult[]) {
  return results.map(result => ({
    result,
    title: normalize(result.title),
    keywords: (result.keywords ?? []).filter((value): value is string => !!value).map(normalize),
    metadata: [result.description ?? '', result.location].map(normalize),
  }));
}

export function searchResults(index: ReturnType<typeof prepareSearch>, terms: readonly string[]) {
  if (!terms.length) return [];
  const query = terms.join(' ');
  return index.flatMap(({ result, title, keywords, metadata }) => {
    if (title === query) return [{ result, rank: 0, total: 0 }];
    if (title.startsWith(query)) return [{ result, rank: 1, total: 0 }];
    const matches = terms.map(term => {
      if (title.includes(term)) return 2;
      if (keywords.some(value => value.includes(term))) return 3;
      return metadata.some(value => value.includes(term)) ? 4 : -1;
    });
    if (matches.includes(-1)) return [];
    return [{ result, rank: Math.max(...matches), total: matches.reduce((sum, match) => sum + match, 0) }];
  }).sort((a, b) => a.rank - b.rank || a.total - b.total || a.result.title.localeCompare(b.result.title, 'ru'))
    .map(({ result }) => result);
}

export function highlightedParts(value: string, terms: readonly string[]) {
  const normalized = normalize(value);
  const ranges = terms.flatMap(term => {
    const matches: { start: number; end: number }[] = [];
    for (let start = normalized.indexOf(term); start >= 0; start = normalized.indexOf(term, start + term.length)) {
      matches.push({ start, end: start + term.length });
    }
    return matches;
  }).sort((a, b) => a.start - b.start);
  const merged: typeof ranges = [];
  for (const range of ranges) {
    const previous = merged.at(-1);
    if (previous && range.start <= previous.end) previous.end = Math.max(previous.end, range.end);
    else merged.push(range);
  }
  let end = 0;
  const parts = merged.flatMap(range => {
    const parts = [
      { text: value.slice(end, range.start), match: false },
      { text: value.slice(range.start, range.end), match: true },
    ];
    end = range.end;
    return parts;
  });
  return [...parts, { text: value.slice(end), match: false }];
}
