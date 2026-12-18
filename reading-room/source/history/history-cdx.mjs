// Search CDX URL metadata only. Actual range acquisition, replay and evidence
// review remain separate steps. See parsers/COMMON-CRAWL-WARC.md.
import {createHash} from 'node:crypto';
import {createReadStream, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const evidence = 'planning/2026-11-28-history-majors/';
const reed = evidence + 'third-pass/chicago/reed-path/historical-path.tsv#L';
const mvsu = evidence + 'follow-up/mvsu/advanced-course-leads.tsv#L';
export const targets = new Map([
  ['reed-384', {
    section: 'Reed HIST 384 · Fall 2011 · David Garrett · CRN 11053',
    evidence: [reed + 2], domain: 'reed.edu', years: ['2011'],
    pattern: 'hist(ory)?.{0,6}384|mexican.{0,6}revolution|garrett.{0,64}384|384.{0,64}garrett'
  }],
  ['reed-220', {
    section: 'Reed HIST 220 · Spring 2012 · Douglas Fix · CRN 31085',
    evidence: [reed + 3], domain: 'reed.edu', years: ['2012'],
    pattern: 'hist(ory)?.{0,6}220|late.{0,6}imperial.{0,6}china|fix.{0,64}220|220.{0,64}fix'
  }],
  ['mvsu-432', {
    section: 'MVSU HI 432-01 · Micah Rueber · Spring 2018 CRN 20134 or Fall 2019 CRN 10576',
    evidence: [mvsu + 6, mvsu + 12], domain: 'mvsu.edu', years: ['2018', '2019'],
    pattern: 'hi(st(ory)?)?.{0,6}432|history.{0,6}of.{0,6}mississippi|mississippi.{0,6}history'
  }],
  ['chicago-29803', {
    section: 'University of Chicago HIST 29803 · Historiography · term open',
    evidence: [evidence + 'panel/major-rules.tsv#L8'], domain: 'uchicago.edu', years: [],
    pattern: '29803|historiography'
  }]
]);

function requireValue(ok, message) {
  if (!ok) throw new Error(message);
}
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const maxResponse = 8 * 1024 * 1024;
const limit = 100;

export function queryURL(target, crawl, page = '0') {
  requireValue(/^CC-MAIN-\d{4}-\d{2}$/.test(crawl), 'Expected CC-MAIN-YYYY-WW');
  requireValue(/^(0|[1-9]\d{0,4})$/.test(page), 'Expected a nonnegative page number');
  const url = new URL('https://index.commoncrawl.org/' + crawl + '-index');
  const params = url.searchParams;
  params.set('url', '*.' + target.domain);
  params.set('output', 'json');
  params.append('filter', '=status:200');
  params.append('filter', '~url:(?i).*(' + target.pattern + ')');
  params.set('page', page);
  params.set('limit', limit);
  return url.href;
}

// Common Crawl returns one flat JSON object per line. Retain the entire
// original row for the checked reader, including any CDXJ prefix.
export function pointer(line) {
  requireValue(Buffer.byteLength(line) + 1 <= 1048576 && !/[\r\n]/.test(line), 'Invalid CDX line length');
  const parts = line.trim().match(/^(?:(\S+)\s+(\d{14})\s+)?(\{.*\})$/);
  requireValue(parts, 'Expected one CDX JSON object or CDXJ line');
  const row = JSON.parse(parts[3]);
  // JSON.parse would silently pick the last duplicate field.
  const tokens = [...parts[3].matchAll(/"(?:\\.|[^"\\])*"\s*(:)?/g)];
  requireValue(Object.values(row).every(v => typeof v !== 'object') &&
    tokens.filter(t => t[1]).length === Object.keys(row).length, 'Expected unique flat CDX fields');
  const timestamp = row.timestamp ?? parts[2];
  requireValue(typeof timestamp === 'string' && /^\d{14}$/.test(timestamp) &&
    (!parts[2] || parts[2] === timestamp), 'Invalid or conflicting capture timestamp');
  requireValue(typeof row.url === 'string' && /^https?:\/\/[^\s\\\x00-\x1f]+$/.test(row.url), 'Invalid target URL');
  const url = new URL(row.url);
  requireValue(!url.username && !url.password, 'Unexpected credentials in target URL');
  requireValue(String(row.status) === '200', 'Expected status 200');
  requireValue(typeof row.digest === 'string' && /^[A-Za-z2-7]{32}$/.test(row.digest), 'Invalid payload SHA-1');
  requireValue(typeof row.filename === 'string' && row.filename.length <= 4096 &&
    /^crawl-data\/CC-MAIN-\d{4}-\d{2}\/(?:[\w.-]+\/)*[\w.-]+\.warc\.gz$/.test(row.filename) &&
    row.filename.split('/').every(x => x !== '.' && x !== '..'), 'Invalid WARC path');
  for (const key of ['offset', 'length']) {
    requireValue(/^(0|[1-9]\d*)$/.test(row[key]) && Number.isSafeInteger(Number(row[key])), 'Invalid ' + key);
  }
  const offset = Number(row.offset);
  const length = Number(row.length);
  const end = offset + length - 1;
  requireValue(length > 0 && Number.isSafeInteger(end), 'Invalid byte range');
  return {url: row.url, timestamp, digest: row.digest, filename: row.filename, offset, length,
    warc_url: 'https://data.commoncrawl.org/' + row.filename, range: 'bytes=' + offset + '-' + end};
}

function relevant(target, capture) {
  const url = new URL(capture.url);
  const host = url.hostname;
  if (host !== target.domain && !host.endsWith('.' + target.domain)) return false;
  const raw = url.pathname + url.search;
  let path;
  try { path = decodeURIComponent(raw); } catch { path = raw; }
  const years = path.match(/(?<!\d)(?:19|20)\d{2}(?!\d)/g) || [];
  if (target.years.length && years.length && !years.some(y => target.years.includes(y))) return false;
  return new RegExp(target.pattern, 'i').test(path);
}

export function candidates(bytes, target, crawl) {
  requireValue(bytes.length <= maxResponse, 'CDX response exceeds 8 MiB');
  const text = new TextDecoder('utf-8', {fatal: true}).decode(bytes);
  const results = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    try {
      const capture = pointer(line);
      requireValue(!crawl || capture.filename.startsWith('crawl-data/' + crawl + '/'), 'Different crawl');
      if (relevant(target, capture)) results.push({line, source_line: i + 1, ...capture});
    } catch (error) {
      throw new Error('CDX line ' + (i + 1) + ': ' + error.message);
    }
  }
  return results;
}

async function readBounded(stream) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    requireValue(size <= maxResponse, 'CDX response exceeds 8 MiB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function run(args, request = fetch) {
  const [mode, key, source, directory, page = '0'] = args;
  const target = targets.get(key);
  const usage = 'Use offline TARGET INPUT NEW_DIR or fetch TARGET CC-MAIN-YYYY-WW NEW_DIR [PAGE]. Targets: ' +
    [...targets.keys()].join(', ');
  requireValue(target && directory && (mode === 'offline' && args.length === 4 ||
    mode === 'fetch' && [4, 5].includes(args.length)), usage);
  const receipt = {target: key, ...target, classification: 'URL candidates only', mode};
  let bytes;
  if (mode === 'fetch') {
    receipt.query = queryURL(target, source, page);
    receipt.limit = limit;
    const response = await request(receipt.query, {
      redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: {'User-Agent': 'Blackball-Syllabus/1.0 (+https://github.com/bl4ckb4ll/syllabus)'}
    });
    const error = 'CDX HTTP ' + response.status + ' for ' + receipt.query;
    requireValue([200, 404].includes(response.status) && response.body, error);
    receipt.http_status = response.status;
    bytes = await readBounded(response.body);
    if (response.status === 404) {
      let message;
      try { message = JSON.parse(bytes).message; } catch { throw new Error(error); }
      requireValue(message === 'No Captures found for: ' + target.domain, error);
      receipt.index_message = message;
    }
    receipt.retrieved_at = new Date().toISOString();
  } else {
    receipt.input = source;
    bytes = await readBounded(createReadStream(source));
  }
  const rows = receipt.index_message ? [] : candidates(bytes, target, mode === 'fetch' ? source : undefined);
  // A fresh directory prevents candidates from a previous run surviving an empty result.
  mkdirSync(directory);
  receipt.response_file = receipt.index_message ? 'index-error.json' : 'index-response.ndjson';
  writeFileSync(join(directory, receipt.response_file), bytes);
  receipt.response_sha256 = sha256(bytes);
  receipt.candidates = rows.map(({line, ...capture}) => {
    const dir = 'row-' + capture.source_line;
    const index_row = dir + '/index-record.json';
    mkdirSync(join(directory, dir));
    const payload = line + '\n';
    writeFileSync(join(directory, index_row), payload);
    return {...capture, index_row, index_row_sha256: sha256(payload)};
  });
  writeFileSync(join(directory, 'candidates.json'), JSON.stringify(receipt, null, 2) + '\n');
  return receipt;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const receipt = await run(process.argv.slice(2));
    console.log(receipt.candidates.length, 'candidate captures. No syllabus or reading verified.');
  } catch (error) {
    console.error(error.message, error.cause?.message ?? '');
    process.exitCode = 1;
  }
}
