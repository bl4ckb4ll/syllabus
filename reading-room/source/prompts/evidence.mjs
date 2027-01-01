// Replay the reviewed bodies and Flexible Pipes first text views without a network.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifyCache} from '../regional/verify-cache.mjs';

export const web = path=>readFileSync(new URL('../../web/'+path,import.meta.url));
export function table(name) {
  const [header,...lines]=web('data/'+name+'.tsv').toString('utf8').replace(/\n+$/,'').split(/\r?\n/);
  const keys=header.split('\t');
  return lines.map((line,i)=>{
    const cells=line.split('\t');
    assert.equal(cells.length,keys.length,name+' line '+(i+2));
    return Object.fromEntries(keys.map((k,j)=>[k,cells[j]]));
  });
}
const digest = data=>createHash('sha256').update(data).digest('hex');
const validDigest = hash=>assert.match(hash,/^[a-f0-9]{64}$/);
export function verifyLedger(docs,rows,guides,schedule) {
  const ids=new Map(), urls=new Set();
  for (const d of docs) {
    assert.ok(!ids.has(d.id) && !urls.has(d.url),'Duplicate source '+d.id);
    assert.equal(new URL(d.url).protocol,'https:');
    assert.equal(d.url.split('#')[0],d.url);
    assert.equal(d.id,digest(d.url).slice(0,20),'URL key mismatch');
    assert.ok(d.access.trim());
    if(d.status==='Captured') {
      validDigest(d.sha256);
      validDigest(d.text_sha256);
      assert.match(d.format,/^(PDF|HTML)$/);
      assert.ok(Number.isSafeInteger(+d.bytes) && +d.bytes>0);
    } else if (d.status==='Git snapshot') {
      assert.match(d.url,/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\//);
      validDigest(d.sha256);
      assert.equal(d.bytes+d.text_sha256,'');
    } else {
      assert.equal(d.status,'HTTP 403');
      assert.equal(d.sha256+d.text_sha256+d.bytes+d.format,'');
    }
    if (d.status!=='Git snapshot') assert.match(d.date,/^\d{4}-\d{2}-\d{2}$/);
    ids.set(d.id,d);
    urls.add(d.url);
  }
  const needed=new Set();
  for (const r of rows) {
    const d=ids.get(r.document);
    assert.equal(d?.url,r.source.split('#')[0],'Wrong document for '+r.id);
    assert.ok(['Earlier collection','Extension'].includes(r.origin),r.id);
    if(r.origin==='Extension') assert.equal(d.status,'Captured','Missing body for '+r.id);
    assert.equal(Boolean(r.wording.trim()),r.extent!=='description','Wording boundary '+r.id);
    if (r.extent==='description') assert.ok(r.note.trim(),r.id);
    if (r.extent==='reference') assert.equal(r.demands,'');
    needed.add(d.url);
  }
  for (const g of guides) {
    assert.equal(ids.get(digest(g.syllabus_url).slice(0,20))?.status,'Captured','Guide '+g.id);
    needed.add(g.syllabus_url);
  }
  for (const s of schedule) for (const link of [s.schedule_source,s.deadline_source]) {
    if (urls.has(link.split('#')[0])) needed.add(link.split('#')[0]);
  }
  assert.deepEqual(needed,urls,'Unreferenced documents');
}

// This detects absent text. It cannot certify editorial scope, punctuation,
// mathematical notation, assignment status or a person's authorship.
const compact = s=>s.normalize('NFKC').replace(/(\p{L})-\s*\n\s*(?=\p{Ll})/gu,'$1')
  .replace(/[\s\u00ad\u200b\ufeff]/gu,'').replace(/[−–]/g,'-').replaceAll('∖','\\')
  .replace(/[’‘]/g,"'").replace(/[“”]/g,'"');
export function verifyViews(directory,docs,rows) {
  let matched=0;
  for (const d of docs) {
    assert.match(d.id,/^[a-f0-9]{20}$/);
    const bytes=readFileSync(join(directory,d.id));
    assert.equal(digest(bytes),d.text_sha256,'Changed text view '+d.id);
    const text=bytes.toString('utf8');
    for(const r of rows.filter(r=>r.document===d.id && r.wording)) {
      const page=d.format==='PDF' && /^p\. (\d+)/.exec(r.locator);
      const section=page ? text.split('\f')[Number(page[1])-1] : text;
      assert.ok(section && compact(section).includes(compact(r.wording)),'Missing passage '+r.id);
      matched++;
    }
  }
  return matched;
}

export function verify() {
  const docs=table('prompt-documents'), rows=table('prompts');
  verifyLedger(docs,rows,table('syllabi'),table('prompt-schedule'));
  return {docs,rows};
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {docs,rows}=verify();
  const bodies=docs.filter(d=>d.status==='Captured');
  if(!process.argv[2])throw Error('Supply the raw cache directory and optionally the text view directory');
  console.log(verifyCache(process.argv[2],bodies));
  if(process.argv[3]) console.log(verifyViews(process.argv[3],bodies,rows)+' passages matched after normalization');
}
