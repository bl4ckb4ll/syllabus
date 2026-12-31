import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rows} from '../../../reading-room/source/history/intake.mjs';
import {national} from '../../../reading-room/source/history/national.mjs';
import {previousLeads,requestList} from './queue.mjs';
import {allowed,hash,review} from './review.mjs';

const read = name=>rows(national+'followup/'+name+'.tsv');

test('rebuild earlier unassigned lead group, with every URL accounted for',()=>{
  const queue=previousLeads(), attempts=read('receipts');
  assert.deepEqual(queue,read('queue'));
  assert.equal(new Set(queue.map(q=>q.unitid)).size,205);
  assert.equal(queue.length,626);
  assert.deepEqual(requestList(queue),attempts.map(r=>r.url));
  assert.equal(attempts.length,613);
  for (const row of attempts) {
    assert.equal(row.id,hash(row.url).slice(0,12));
    if(row.status==='extracted') assert.match(row.sha256,/^[0-9a-f]{64}$/);
  }
  const success=new Set(attempts.filter(r=>r.status==='extracted').map(r=>r.url));
  assert.equal(success.size,428);
  assert.equal(new Set(queue.filter(q=>success.has(q.url)).map(q=>q.unitid)).size,149);
});

test('offline replay distinguishes no copy, no text, and a source with text',async()=>{
  assert.equal(allowed('https://wrong.example.org/file'),false);
  assert.equal(allowed('https://right.edu@wrong.edu/'),false);
  assert.equal(allowed('https://right.edu/login'),false);
  const dir=mkdtempSync(join(tmpdir(),'syllabus-'));
  const url='https://history.example.edu/syllabus.html';
  try {
    const receipt=await review(url,dir);
    assert.equal(receipt.status,'no_local_copy');
    const file=join(dir,receipt.id+'.raw');
    writeFileSync(file,'<html><script>alert(1)</script></html>');
    assert.equal((await review(url,dir)).status,'empty_text');
    const body='<html><p>Week one</p></html>';
    writeFileSync(file,body);
    const result=await review(url,dir);
    assert.equal(result.status,'extracted');
    assert.equal(result.sha256,hash(body));
  } finally { rmSync(dir,{recursive:true,force:true}); }
});

test('trace every course to a source or an explicitly indexed extract',()=>{
  const sources=read('sources');
  assert.equal(sources.length,157);
  assert.equal(new Set(sources.map(r=>r.course)).size,157);
  assert.equal(new Set(sources.filter(r=>r.kind==='source_bytes').map(r=>r.sha256)).size,134);
  const cache=new Map();
  for(const r of sources) {
    if(!cache.has(r.folder)) cache.set(r.folder,read(r.folder+'/courses'));
    const section=cache.get(r.folder)[+r.line-2];
    assert.equal(section.course,r.course);
    assert.equal(section.source.split('#')[0],r.url);
    assert.equal(section.sha256,r.sha256);
    assert.ok(allowed(r.url),r.url);
    if(r.kind!=='source_bytes') {
      assert.equal(r.course,'uaf-hist-f132x-fxa-summer-2021');
      const line=read(r.folder+'/readings').find(t=>t.course===r.course);
      assert.equal(hash(Object.values(line).join('\t')+'\n'),r.sha256);
    }
  }
});

test('title search receipts pin the correct query, response and chosen item',()=>{
  const queries=read('access/queries');
  assert.equal(queries.length,91);
  for(const r of queries) assert.equal(hash(r.url),r.query);
  const copies=read('access/copies');
  for(const r of read('access/title-receipts')) {
    assert.ok(queries.some(q=>q.query===r.query&&q.hash===r.batch_hash),r.reading);
    assert.ok(copies.some(c=>c.reading===r.reading&&c.url==='https://archive.org/details/'+r.identifier));
  }
});
