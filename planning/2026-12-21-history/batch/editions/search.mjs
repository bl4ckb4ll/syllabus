// Produce candidates for review in a private directory. Search results never edit the catalog.
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {isbns, readingISBNs, lookup} from '../../../../reading-room/source/history/discover-archive.mjs';
import {findCopies, parseReadings} from '../../../../reading-room/source/history/discover-archive-title.mjs';
import {table} from '../../../../reading-room/source/history/intake.mjs';

const [mode, cache, input, titleSearch] = process.argv.slice(2);
assert(['--save', '--offline'].includes(mode) && cache && input &&
  (!titleSearch || titleSearch === '--titles'), 'Expected --save|--offline PRIVATE_DIRECTORY INPUT.tsv [--titles]');
const keys=['reading','isbn','identifier','title','creator','year','restricted','assigned_title','assigned_author','status'];
const digest = data => createHash('sha256').update(data).digest('hex');
const clean = value => String(value ?? '').replace(/\s+/gu,' ').trim();
const tidy = row => Object.fromEntries(Object.entries(row).map(([k,v]) => [k,clean(v)]));
const queries=[], source = new Map();
const readings=parseReadings(readFileSync(input,'utf8'));
if (mode==='--save') mkdirSync(cache,{recursive:true});
async function get(url) {
  const query=digest(url), file=resolve(cache,query+'.json');
  if (mode==='--save' && !existsSync(file)) {
    for (let attempt = 0; ; attempt++) {
      try {
        const result = await fetch(url, {signal:AbortSignal.timeout(50000)});
        if (!result.ok) throw Error(result.status+' '+url);
        const bytes=Buffer.from(await result.arrayBuffer());
        const {response}=JSON.parse(bytes);
        assert(Array.isArray(response?.docs));
        writeFileSync(file,bytes,{flag:'wx'});
        break;
      } catch(error) {
        if (attempt >= 2) throw error;
        await wait(1500*(attempt+1));
      }
    }
  }
  const bytes=readFileSync(file);
  const {response}=JSON.parse(bytes);
  const limit=Number(new URL(url).searchParams.get('rows'));
  assert.equal(response.docs.length, Math.min(limit,response.numFound-response.start),'incomplete page');
  for (const doc of response.docs) {
    for(const isbn of isbns(doc.isbn)) if (new URL(url).searchParams.get('q').includes(isbn)) source.set(isbn+'/'+doc.identifier,query);
  }
  queries.push({query,hash:digest(bytes),url});
  return bytes;
}
const hits=await lookup(readings, async url=>JSON.parse(await get(url)));
const results=hits.filter(hit=>hit.identifier).map(hit=>({...hit,method:'isbn',
  query:source.get(hit.isbn+'/'+hit.identifier),
  access:String(hit.restricted)==='true'?'Access restricted':'Access unverified'}));
if (titleSearch) {
  // Reuse the existing rule that a title fallback requires an explicit miss for every valid ISBN.
  const isbnTable=table(keys,hits.map(tidy));
  for(const [method,report] of [['title',undefined],['fallback',isbnTable]]) {
    results.push(...(await findCopies(readings,get,report)).filter(r=>r.identifier).map(r=>({...r,method})));
  }
}
writeFileSync(resolve(cache,'queries.tsv'),table(['query','hash','url'],queries));
const requested=readings.filter(r=>readingISBNs(r).length);
console.error(queries.length+' queries, '+requested.length+' readings with valid ISBNs, '+results.length+' candidates');
process.stdout.write(table(['reading','method','isbn','identifier','title','creator','year','access','query'], results.map(tidy)));
