// Retain the three original edited selections. Rebuild the additional
// sections and paths from the reviewed intake without network access.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {root, data, rows, additions, table} from './intake.mjs';
import {addUSF} from './usf.mjs';
import {addNational} from './national.mjs';
import {projectCoverage} from './coverage.mjs';
import {curriculum} from './curriculum.mjs';
import {addMIT} from './mit.mjs';
import {addYale} from './yale.mjs';
import {readingISBNs} from './discover-archive.mjs';

const selections = new Set(['grinnell-history-2020-2023', 'fsu-history-2026-example', 'miami-history-2026-example']);
const tables = ['degree-paths','degree-path-courses','degree-path-readings','degree-path-gaps','degree-path-copies'];

export function rebuild() {
  const sources = tables.map(key => rows(data + key + '.tsv'));
  const [paths, courses, books, gaps] = sources.slice(0, 4).map(list =>
    list.filter(r => selections.has(r.path || r.id)));
  const originals = new Set(books.map(b => b.id));
  const copies = sources[4].filter(c => originals.has(c.reading));
  const result = [paths, courses, books, gaps, copies];
  additions(books.slice(), ...result);
  addMIT(...result);
  addYale(...result);
  addUSF(...result);
  addNational(...result);
  copies.push({reading:'mit-152-84', label:'Open Our Chinese Ally at the Internet Archive',
    url:'https://archive.org/details/OurChineseAlly/page/n1/mode/2up',
    detail:'MIT’s session 13 links this 1944 pamphlet. Reader access may vary.'});
  for (const b of books) {
    if (!b.isbn) b.isbn = readingISBNs(b)[0] || '';
    if (b.isbn && /^(?:97[89])?\d{9}[\dX]$/.test(b.portion)) {
      b.isbn = b.portion;
      b.portion = '';
    }
  }
  const directory = projectCoverage(paths,courses,books);
  return tables.map((key, index) => ({
    file: new URL(data + key + '.tsv', root),
    content: table(Object.keys(sources[index][0]), result[index])
  })).concat(directory, curriculum(directory.values,paths,courses,books));
}

export function checkProjection() {
  for (const {file, content} of rebuild()) {
    const existing = readFileSync(file, 'utf8');
    if (existing !== content) {
      const before = existing.split('\n');
      const line = content.split('\n').findIndex((s,i) => before[i] !== s);
      assert.fail(file.pathname + ' differs at line ' + (line + 1) + '. Review the input and rebuild.');
    }
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--write') {
    for (const {file, content} of rebuild()) writeFileSync(file, content);
  } else checkProjection();
}
