// Reuse the Reading Room's ISBN, title and confirmed-miss searches.
// Keep payloads and rejected candidates private. This command prints review
// material only. It cannot select or publish a copy.
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {lookup,isbns} from '../../../reading-room/source/history/discover-archive.mjs';
import {findCopies,parseReadings} from '../../../reading-room/source/history/discover-archive-title.mjs';
import {rows,table} from '../../../reading-room/source/history/intake.mjs';
import assert from 'node:assert/strict';

const [folder,mode,cache,...extra]=process.argv.slice(2);
if(!['recovery','portals'].includes(folder) || !['--save','--offline','--check'].includes(mode) || !cache || extra.length)
  throw Error('Usage: node lookup.mjs recovery|portals --save|--offline|--check PRIVATE_DIRECTORY');
const assignments=parseReadings(await readFile(new URL('../'+folder+'/readings.tsv',import.meta.url),'utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const receipts=[];
const pages=new Map();
if(mode==='--save') await mkdir(cache,{recursive:true});
async function request(url) {
  const query=sha(url), file=resolve(cache,query+'.json');
  let bytes;
  try { bytes=await readFile(file); }
  catch(error) {
    if(mode!=='--save'||error.code!=='ENOENT') throw error;
    const response=await fetch(url,{signal:AbortSignal.timeout(60000)});
    if(!response.ok) throw Error(response.status+' '+url);
    bytes=Buffer.from(await response.arrayBuffer());
    JSON.parse(bytes);
    await writeFile(file,bytes,{flag:'wx'});
  }
  const {response}=JSON.parse(bytes);
  // Reject incomplete final pages as well as the truncated intermediate
  // pages rejected by the shared lookup.
  const limit=Number(new URL(url).searchParams.get('rows'));
  if(response.docs.length!==Math.min(limit,response.numFound-response.start))
    throw Error('Truncated results for '+url);
  receipts.push({folder,query,hash:sha(bytes),url});
  if(new URL(url).searchParams.get('q').includes(' AND isbn:')) {
    for(const item of response.docs) {
      for(const code of isbns(item.isbn)) pages.set(item.identifier+'/'+code,query);
    }
  }
  return bytes;
}
const clean=value=>String(value??'').replace(/\s+/gu,' ').trim();
const compact=row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[k,clean(v)]));
const isbn=await lookup(assignments,async url=>JSON.parse(await request(url)));
const fields=['reading','isbn','identifier','title','creator','year','restricted','assigned_title','assigned_author','status'];
const isbnText=table(fields,isbn.map(compact));
const exact=isbn.filter(r=>r.identifier).map(r=>({...r,method:'isbn',query:pages.get(r.identifier+'/'+r.isbn),
  access:String(r.restricted)==='true'?'Access restricted':'Access unverified'}));
const byTitle=await findCopies(assignments,request);
const fallback=await findCopies(assignments,request,isbnText);
const candidates=[...exact,...byTitle.map(r=>({...r,method:'title'})),...fallback.map(r=>({...r,method:'fallback'}))];
const review=[];
for(const row of assignments) {
  const matches=candidates.filter(r=>r.reading===row.id);
  if(!matches.length) matches.push({method:'no_terms'});
  for(const hit of matches) review.push(compact({...hit,reading:row.id,
    assigned_title:row.title,assigned_author:row.author,edition:row.edition,
    isbn_result:[...new Set(isbn.filter(r=>r.reading===row.id).map(r=>r.status))].join('|')}));
}
const columns=['reading','assigned_title','assigned_author','edition','isbn_result','method',
  'isbn','identifier','title','creator','year','access','query'];
if(mode==='--check') {
  const ledger=name=>rows('planning/2026-12-21-history/access/'+name+'.tsv');
  assert.deepEqual(receipts,ledger('queries').filter(r=>r.folder===folder));
  const decisions=ledger('review').filter(r=>r.folder===folder);
  assert.deepEqual(decisions.map(r=>r.reading),assignments.map(r=>r.id));
  for(const d of decisions) {
    const results=review.filter(r=>r.reading===d.reading);
    assert.equal(results.filter(r=>r.identifier).length,Number(d.candidates),d.reading);
    assert.equal(results[0].method,d.method,d.reading);
    assert.equal(results[0].isbn_result,d.isbn_result,d.reading);
  }
  const matches=ledger('matches').filter(m=>decisions.some(d=>d.reading===m.reading));
  for(const m of matches)
    assert(review.some(r=>columns.every(k=>(r[k]??'')===m[k])),m.reading+' '+m.identifier);
  console.log(folder,receipts.length+' requests, '+decisions.length+' decisions, '+matches.length+' links replayed');
} else {
  await writeFile(resolve(cache,folder+'-queries.tsv'),table(['folder','query','hash','url'],receipts));
  process.stdout.write(table(columns,review));
}
