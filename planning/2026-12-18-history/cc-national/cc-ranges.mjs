// A pinned Common Crawl SURT interval. Read-only discovery from the public
// CC static index, distinct from retrieving and authenticating WARC records.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, mkdirSync, renameSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';

export const crawl = 'CC-MAIN-2026-47';
export const base = 'https://data.commoncrawl.org/cc-index/collections/' + crawl + '/indexes/';
export const sha256 = b => createHash('sha256').update(b).digest('hex');
export const index = {file: 'cluster.idx', start: 61285986, end: 62193170};
const indexDigest = '95ecd9a206bdaf81a04b9219bdb6edc9b59abfe1ffe4c3fa6a9e7f821e9a8347';
const MiB = 1024 * 1024;

export function plan(bytes) {
  assert.equal(sha256(bytes), indexDigest, 'Unexpected cluster interval');
  const blocks = bytes.toString('utf8').trimEnd().split('\n').map(line => {
    const [key, file, offset, length] = line.split('\t');
    assert.match(file, /^cdx-\d{5}\.gz$/);
    assert.ok(/^\d+$/.test(offset) && /^\d+$/.test(length));
    return {key, file, start: +offset, end: +offset + +length - 1};
  });
  assert.ok(blocks[0].key < 'edu,' && blocks.at(-1).key > 'edu-');
  assert.ok(blocks.slice(1,-1).every(r => r.key.startsWith('edu,')));
  // The block starting before edu, may include its earliest URLs.
  // The first block starting beyond edu, is only an upper bound.
  const ranges = [];
  for (const {file,start,end} of blocks.slice(0,-1)) {
    const prev = ranges.at(-1);
    if (prev && file === prev.file) assert.equal(start, prev.end + 1);
    if (prev && file === prev.file && end - prev.start + 1 <= 64 * MiB) {
      prev.end = end;
      prev.blocks++;
    } else ranges.push({file,start,end,blocks:1});
  }
  return ranges;
}

export const basename = r => r.file + '.' + r.start + '-' + r.end;
export function readRange(directory, r) {
  const path = join(directory, basename(r));
  const receipt = JSON.parse(readFileSync(path + '.json','utf8'));
  assert.equal(receipt.url, base + r.file);
  assert.equal(receipt.range, 'bytes=' + r.start + '-' + r.end);
  assert.equal(receipt.status, 'verified');
  assert.equal(receipt.http, 206);
  assert.ok(receipt.content_range.startsWith('bytes ' + r.start + '-' + r.end + '/'));
  const bytes = readFileSync(path);
  assert.equal(bytes.length, r.end - r.start + 1);
  assert.equal(sha256(bytes), receipt.sha256);
  return {receipt, bytes};
}

export async function acquire(directory, r, request = fetch) {
  const path = join(directory, basename(r));
  if (existsSync(path + '.json') && existsSync(path)) return readRange(directory,r).receipt;
  const receipt = {url: base + r.file, range: 'bytes=' + r.start + '-' + r.end,
    started: new Date().toISOString(), status:'failed'};
  try {
    const res = await request(receipt.url, {redirect:'error', signal:AbortSignal.timeout(75000),
      headers: {Range:receipt.range,'Accept-Encoding':'identity',
        'User-Agent':'Blackball-Syllabus/1.0 (+https://github.com/bl4ckb4ll/syllabus)'}});
    receipt.http = res.status;
    receipt.content_range = res.headers.get('content-range') || '';
    const m = receipt.content_range.match(/^bytes (\d+)-(\d+)\/(\d+)$/);
    if (res.status !== 206 || !m || +m[1] !== r.start || +m[2] !== r.end || +m[3] <= r.end) {
      await res.body?.cancel();
      throw Error('Invalid HTTP status or Content-Range');
    }
    const chunks = [];
    let size = 0;
    const expected = r.end - r.start + 1;
    for await (const chunk of res.body) {
      size += chunk.length;
      assert.ok(size <= expected, 'Oversized response');
      chunks.push(chunk);
    }
    assert.equal(size, expected, 'Truncated response');
    const bytes = Buffer.concat(chunks);
    receipt.sha256 = sha256(bytes);
    writeFileSync(path + '.tmp', bytes);
    renameSync(path + '.tmp',path);
    receipt.status = 'verified';
  } catch (e) {
    receipt.error = e.message;
  }
  receipt.finished = new Date().toISOString();
  writeFileSync(path + '.json', JSON.stringify(receipt) + '\n');
  return receipt;
}

async function main(directory) {
  assert.ok(directory,'Usage: node cc-ranges.mjs CACHE_DIRECTORY');
  mkdirSync(directory,{recursive:true});
  const initial = await acquire(directory,index);
  assert.equal(initial.status,'verified',JSON.stringify(initial));
  const ranges = plan(readRange(directory,index).bytes);
  console.log(ranges.length, 'static ranges, .edu interval only');
  let failures = 0;
  for (const [i,r] of ranges.entries()) {
    if (!existsSync(join(directory, basename(r)))) await sleep(1100);
    const receipt = await acquire(directory,r);
    console.log(i+1,basename(r),receipt.http,receipt.status,receipt.error || '');
    if (receipt.status !== 'verified') {
      process.exitCode = 1;
      if ([403,429].includes(receipt.http) || ++failures >= 3) break;
    } else failures = 0;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(process.argv[2]);
