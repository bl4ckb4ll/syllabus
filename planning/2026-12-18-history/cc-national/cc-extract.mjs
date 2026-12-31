// Derive a small intermediate file of host counts and possible History URLs
// from each verified sequence of concatenated gzip members.
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {Readable} from 'node:stream';
import {createGunzip} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {basename, index, plan, readRange, sha256} from './cc-ranges.mjs';

export function interesting(key) {
  return /hist|syllab|(?:^|[\/,._-])(?:his|hst|amh|euh|afh|lah|woh|ash)(?:[0-9]|[-_.+%/])/.test(key);
}

export async function extract(bytes) {
  const hosts = new Map();
  const rows = [];
  let records = 0, edu = 0, line = 0;
  const stream = Readable.from([bytes]).pipe(createGunzip({chunkSize:1024*1024}));
  stream.setEncoding('utf8');
  let carry = '';
  for await (const chunk of stream) {
    const lines = (carry + chunk).split('\n');
    carry = lines.pop();
    for (const record of lines) {
      line++;
      if (!record) continue;
      records++;
      if (!record.startsWith('edu,')) continue;
      edu++;
      const end = record.indexOf(')');
      if (end < 0) continue;
      // Copy the key rather than retaining the much larger input string.
      const host = Buffer.from(record.slice(0,end)).toString();
      hosts.set(host, (hosts.get(host)||0) + 1);
      if (!interesting(record.slice(0,record.indexOf(' ')))) continue;
      const value = record.indexOf(' {');
      if (value < 0) continue;
      const meta = JSON.parse(record.slice(value+1));
      if (String(meta.status) !== '200' || !meta.url) continue;
      // Do not preserve credentials, signed URLs, or login redirects.
      let url;
      try { url = new URL(meta.url); } catch { continue; }
      if (url.username || url.password || url.href.length > 900 ||
          /(?:login|[?&](?:[^=&]*token|samlrequest|signature|access_key|email|password|key|sessionid|auth)=)/i.test(url.href)) continue;
      if (!/syllab|readings?|reading[-_]?list|(?:\.pdf|\.docx?|\.rtf|\.txt)(?:$|[?#])|\/(?:his|hist|history|hst)[ +_\/%-]*(?:\d|%20)/i.test(url.href)) continue;
      rows.push([line, Buffer.from(record).toString()]);
    }
    if (carry.length > 1048576) throw Error('Oversized index line');
  }
  if (carry) throw Error('Truncated index line');
  return {records, edu, hosts:[...hosts], rows};
}

export function partName(directory,r) {
  return join(directory, basename(r) + '.summary');
}
const code = sha256(readFileSync(new URL(import.meta.url)));
export function summary(directory, r, receipt) {
  const value = JSON.parse(readFileSync(partName(directory,r),'utf8'));
  if (value.code !== code || value.source !== receipt.sha256) throw Error('Stale CDX summary');
  return value;
}
async function main(directory) {
  const ranges = plan(readRange(directory,index).bytes);
  let missing = 0;
  for (const [i,r] of ranges.entries()) {
    if (!existsSync(join(directory, basename(r)+'.json'))) { missing++; continue; }
    const {bytes,receipt} = readRange(directory,r);
    const file = partName(directory,r);
    if (existsSync(file)) {
      try { summary(directory,r,receipt); continue; } catch { /* recompute */ }
    }
    const result = await extract(bytes);
    writeFileSync(file,JSON.stringify({code, source:receipt.sha256, ...result}));
    console.log(i+1,result.records,result.edu,result.rows.length);
  }
  if (missing) throw Error(missing + ' ranges are absent. Counts must wait for complete retrieval.');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await main(process.argv[2]);
