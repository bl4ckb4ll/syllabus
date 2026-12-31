import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {candidates, pointer, queryURL, run, targets} from './history-cdx.mjs';

const fixture = 'parsers/fixtures/common-crawl/reed-20260906235851';
const raw = readFileSync(join(fixture, 'index-response.ndjson'));
const first = readFileSync(join(fixture, 'index-row.json'), 'utf8').trim();
const row = JSON.parse(first);
const synthetic = url => JSON.stringify({...row, url});
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('the authentic Reed homepage is a range control only', () => {
  assert.equal(raw.toString().split('\n')[0], first);
  const capture = pointer(first);
  assert.equal(capture.range, 'bytes=843666201-843675567');
  assert.equal(capture.warc_url, 'https://data.commoncrawl.org/' + row.filename);
  const range = readFileSync(join(fixture, 'range.warc.gz'));
  assert.equal(capture.length, range.length);
  assert.equal(digest(range), 'f9652a22cff1d6b5649b6bf9420b9c7c6c7058019348e8d201cb03ed42cf5d58');
  for (const target of targets.values()) assert.deepEqual(candidates(raw, target), []);
});

test('bounded queries encode a status and URL filter for each gap', () => {
  for (const target of targets.values()) {
    const url = new URL(queryURL(target, 'CC-MAIN-2026-39', '2'));
    assert.equal(url.origin, 'https://index.commoncrawl.org');
    assert.equal(url.searchParams.get('url'), '*.' + target.domain);
    assert.deepEqual(url.searchParams.getAll('filter'), ['=status:200', '~url:(?i).*(' + target.pattern + ')']);
    assert.equal(url.searchParams.get('limit'), '100');
    assert.equal(url.searchParams.get('page'), '2');
  }
  assert.throws(() => queryURL(targets.get('reed-384'), '../foo'));
  assert.throws(() => queryURL(targets.get('reed-384'), 'CC-MAIN-2026-39', '-1'));
});

test('synthetic URL matches respect host boundaries and explicit year conflicts', () => {
  for (const [key, url] of [
    ['reed-384', 'https://www.reed.edu/history/garrett/syllabi/2011%20Fall%20384.pdf'],
    ['reed-220', 'https://people.reed.edu/~fix/HIST_220_2012.pdf'],
    ['mvsu-432', 'https://www.mvsu.edu/sites/default/files/hi_432_spring_2018_syllabus.pdf'],
    ['chicago-29803', 'https://guides.lib.uchicago.edu/HIST29803']
  ]) {
    const bytes = Buffer.from(synthetic(url));
    assert.deepEqual(candidates(bytes, targets.get(key)).map(c => c.url), [url]);
  }
  for (const url of [
    'https://www.reed.edu/HIST_220_2022.pdf', 'https://notreed.edu/hist220.pdf',
    'https://reed.edu.example.net/HIST220', 'https://www.reed.edu/hist384'
  ]) assert.deepEqual(candidates(Buffer.from(synthetic(url)), targets.get('reed-220')), []);
});

test('reject malformed rows and pointers incompatible with the checked reader', () => {
  for (const bad of [
    {digest: 'sha1:' + row.digest}, {status: '404'}, {filename: row.filename.replace('segments', '..')},
    {length: '0'}, {offset: '01'}, {offset: '9007199254740991'}, {url: 'file:///tmp/example'}
  ]) assert.throws(() => pointer(JSON.stringify({...row, ...bad})));
  assert.throws(() => pointer(first.replace('{', '{"url":"https://www.reed.edu/",')));
  assert.throws(() => pointer('edu,reed)/ 20200101000000 ' + first));
  assert.throws(() => candidates(raw, targets.get('reed-384'), 'CC-MAIN-2025-50'));
  assert.throws(() => candidates(Buffer.from('{"error":"failed"}'), targets.get('reed-384')));
});

test('a CDXJ candidate retains its original source line, replay input, and hashes', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'history-cdx-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const input = join(dir, 'sample.cdxj');
  const output = join(dir, 'result');
  const sample = 'edu,reed)/hist384 ' + row.timestamp + ' ' + synthetic('https://www.reed.edu/hist384');
  const bytes = Buffer.from(first + '\r\n' + sample + '\r\n');
  writeFileSync(input, bytes);
  await run(['offline', 'reed-384', input, output]);
  const receipt = JSON.parse(readFileSync(join(output, 'candidates.json'), 'utf8'));
  assert.equal(receipt.response_sha256, digest(bytes));
  assert.deepEqual(readFileSync(join(output, 'index-response.ndjson')), bytes);
  assert.equal(receipt.candidates.length, 1);
  const capture = receipt.candidates[0];
  assert.equal(capture.source_line, 2);
  assert.equal(capture.index_row_sha256, digest(sample + '\n'));
  assert.equal(readFileSync(join(output, capture.index_row), 'utf8'), sample + '\n');
  await assert.rejects(run(['offline', 'reed-384', input, output]), {code: 'EEXIST'});
});

test('an explicit no-captures response differs from an unavailable index', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'history-cdx-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const args = ['fetch', 'reed-220', 'CC-MAIN-2026-39', join(dir, 'result')];
  for (const status of [404, 502]) {
    await assert.rejects(run(args, async () => new Response('unavailable', {status})), /CDX HTTP/);
  }
  const json = '{"message":"No Captures found for: reed.edu"}';
  const receipt = await run(args, async () => new Response(json, {status: 404}));
  assert.deepEqual(receipt.candidates, []);
  assert.equal(receipt.http_status, 404);
  assert.equal(readFileSync(join(args[3], receipt.response_file), 'utf8'), json);
});
