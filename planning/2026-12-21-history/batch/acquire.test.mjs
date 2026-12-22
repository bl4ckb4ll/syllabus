import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pending} from './acquire.mjs';
import {before,here,compare} from '../portals/review.mjs';
import {rows} from '../../../reading-room/source/history/intake.mjs';

function read(file) {
  const [keys,...data]=readFileSync(new URL(file,import.meta.url),'utf8').trimEnd().split('\n');
  return data.map(line=>Object.fromEntries(keys.split('\t').map((name,i)=>[name,line.split('\t')[i]])));
}

test('the remaining 894 public documents exclude every prior sample, review and hold',()=>{
  const queue=pending();
  const used=new Set([...rows(before+'courses.tsv'),...rows(here+'receipts.tsv')].map(s=>s.course));
  assert.equal(used.size,82);
  const receipts=read('receipts.tsv');
  assert.equal(receipts.length,894);
  for (const [i,s] of queue.entries()) {
    assert.ok(!used.has(s.course));
    const r=receipts[i];
    assert.equal(r.course,s.course);
    assert.equal(r.source,s.source);
    assert.equal(r.status,'extracted');
    assert.match(r.sha256,/^[a-f0-9]{64}$/);
    assert.match(r.blocks,/^\d+$/);
  }
  assert.equal(receipts.filter(s=>Number(s.blocks)>0).length,893);
  const pages=read('portal-index.tsv');
  assert.equal(pages.length,28);
  for (const [i,r] of rows(here+'portal-index.tsv').entries()) {
    assert.match(pages[i].sha256,/^[a-f0-9]{64}$/);
    assert.deepEqual({...pages[i],sha256:r.sha256},r);
  }
});

test('only the reviewed punctuation change is admitted, not a new change or removed listing',()=>{
  const live=pending().filter(s=>s.slug==='tamucc' && s.title==='US HISTORY to 1865');
  assert.equal(live.length,22);
  const [s]=live;
  assert.equal(compare(s,undefined),'not relisted');
  for (const key of ['code','source','term','title','slug','course']) {
    assert.equal(compare(s,{...s,[key]:'changed'}),'metadata changed');
  }
});

test('instructor ledger contains section names without contact fields',()=>{
  const ids=new Set(pending().map(s=>s.course));
  const instructors=read('instructors.tsv');
  assert.equal(instructors.length,883);
  for (const r of instructors) {
    assert.ok(ids.delete(r.course));
    assert.match(r.locator,/^text line [1-9]\d*$/);
    assert.match(r.instructor,/^[\p{L}\p{M} .,'"’()\-]{2,68}$/u);
    assert.doesNotMatch(r.instructor,/office|e-?mail|telephone|address|https?/i);
  }
});
