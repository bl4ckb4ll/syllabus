// Identify catalog records for human review. An ISBN match does not prove the
// title, translator, accessibility or suitability of a scan for an assignment.
// node discover-archive.mjs degree-path-readings.tsv --save /tmp/book-search > candidates.tsv
// Repeat using --offline /tmp/book-search to check the same catalog responses.
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

function checkDigit(first) {
  const ten = first.length === 9, mod = ten ? 11 : 10;
  const sum = [...first].reduce((s, n, i) => s + Number(n) * (ten ? 10 - i : i % 2 ? 3 : 1), 0);
  return '0123456789X'[(mod - sum % mod) % mod];
}

export function isbns(value) {
  const results = new Set();
  for (let s of String(value ?? '').toUpperCase().replace(/[-\s]/g, '').match(/\d+X?/g) ?? []) {
    if (!/^(?:\d{9}[\dX]|97[89]\d{10})$/.test(s) || s.at(-1) !== checkDigit(s.slice(0, -1))) continue;
    if (s.length === 10) {
      const first = '978' + s.slice(0, -1);
      s = first + checkDigit(first);
    }
    results.add(s);
  }
  return [...results];
}

// Several earlier ledgers wrote the ISBN into the edition or assigned-portion
// field. Accept whole numbers only, so page ranges and dates do not join.
export function readingISBNs(row) {
  const explicit = isbns(row.isbn);
  if (explicit.length) return explicit;
  const words = [row.edition, row.portion].join(' ');
  return isbns(words.match(/\b(?:97[89][ -]?)?(?:\d[ -]?){9}[\dXx]\b/g));
}

export async function lookup(readings, get) {
  const codes = [...new Set(readings.flatMap(readingISBNs))].sort();
  const hits = new Map(codes.map(code => [code, []]));
  for (let i = 0; i < codes.length; i += 25) {
    const batch = codes.slice(i, i + 25);
    const terms = batch.flatMap(code => {
      const stem = code.slice(3, 12);
      return code.startsWith('978') ? [code, stem + checkDigit(stem)] : [code];
    });
    const q = 'mediatype:texts AND isbn:(' + terms.join(' OR ') + ')';
    for (let page = 1; ; page++) {
      const params = new URLSearchParams({q, 'fl[]': 'identifier,title,creator,isbn,year,access-restricted-item',
        'sort[]': 'identifier asc', page, rows: 500, output: 'json'});
      const {response} = await get('https://archive.org/advancedsearch.php?' + params);
      if (!Array.isArray(response?.docs) || !Number.isInteger(response.numFound) ||
          response.start !== (page - 1) * 500) throw Error('Unexpected archive.org search response');
      for (const doc of response.docs) {
        if (!/^[A-Za-z0-9][\w.-]+$/.test(doc.identifier)) continue;
        for (const code of isbns(doc.isbn)) if (batch.includes(code)) hits.get(code).push(doc);
      }
      if (response.start + response.docs.length >= response.numFound) break;
      if (response.docs.length !== 500) throw Error('Incomplete archive.org results');
    }
  }
  const candidates = [];
  for (const r of readings) {
    const codes = readingISBNs(r);
    const info = {reading: r.id, assigned_title: r.title, assigned_author: r.author};
    if (!codes.length) candidates.push({...info, status: r.isbn ? 'invalid' : 'missing'});
    for (const isbn of codes) {
      if (!hits.get(isbn).length) candidates.push({...info, isbn, status: 'no match'});
      for (const doc of hits.get(isbn)) {
        const {identifier, title, creator, year} = doc;
        candidates.push({...info, isbn, identifier, title, creator, year,
          restricted: doc['access-restricted-item'], status: 'review'});
      }
    }
  }
  return candidates;
}

async function main() {
  const {positionals, values} = parseArgs({allowPositionals: true, options: {
    save: {type: 'string'}, offline: {type: 'string'}
  }});
  if (positionals.length !== 1 || values.save && values.offline)
    throw Error('Usage: node discover-archive.mjs degree-path-readings.tsv [--save DIR | --offline DIR]');
  const [names, ...lines] = (await readFile(positionals[0], 'utf8')).trimEnd().split(/\r?\n/);
  const fields = names.split('\t');
  for (const key of ['id', 'title', 'author', 'isbn']) if (!fields.includes(key)) throw Error('No column ' + key);
  const readings = lines.filter(Boolean).map(line => {
    const cells = line.split('\t');
    return Object.fromEntries(fields.map((key, i) => [key, cells[i]]));
  });
  if (values.save) await mkdir(values.save, {recursive: true});
  const rows = await lookup(readings, async url => {
    const filename = createHash('sha256').update(url).digest('hex') + '.json';
    if (values.offline) return JSON.parse(await readFile(resolve(values.offline, filename)));
    const response = await fetch(url, {signal: AbortSignal.timeout(60000)});
    if (!response.ok) throw Error(response.status + ' ' + url);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (values.save) await writeFile(resolve(values.save, filename), bytes);
    return JSON.parse(bytes);
  });
  const header = ['reading','isbn','identifier','title','creator','year','restricted','assigned_title','assigned_author','status'];
  console.log(header.join('\t'));
  for (const row of rows) console.log(header.map(k => String(row[k] ?? '').replace(/\s+/g, ' ').trim()).join('\t'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
