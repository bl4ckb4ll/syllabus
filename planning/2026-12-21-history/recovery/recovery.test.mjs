import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {rows,table} from '../../../reading-room/source/history/intake.mjs';
import {triage} from './triage.mjs';

const file = name=>new URL(name+'.tsv',import.meta.url);
const courses=rows(file('courses'));
const readings=rows(file('readings'));
const receipts=rows(file('receipts'));
const prior=rows(new URL('../../2026-12-18-history/followup/receipts.tsv',import.meta.url));
const ids = (list,key) => new Set(list.map(r=>r[key]));

test('Reproduce the 138 follow-up gaps without consulting the new reading counts',()=>{
  const resume=triage();
  assert.equal(readFileSync(file('triage'),'utf8'),table(Object.keys(resume[0]),resume));
  assert.equal(ids(resume,'unitid').size,138);
  const readable=resume.filter(r=>r.prior_text);
  assert.equal(readable.length,85);
  assert.equal(readable.filter(r=>r.readings).length,20);
  assert.equal(resume.filter(r=>!r.prior_text && r.attempts).length,7);
  const earlier=new Set(resume.flatMap(r=>r.prior_ids.split('|')));
  const extracted=prior.filter(r=>earlier.has(r.id) && r.status==='extracted');
  assert.equal(extracted.length,169);
  const replay=new Map(receipts.map(r=>[r.id,r]));
  assert.equal(replay.size,189);
  assert.equal(extracted.filter(r=>replay.get(r.id).sha256!==r.sha256).length,34);
  const sources=ids(courses,'source');
  assert.equal(sources.size,28);
  assert.equal(extracted.filter(r=>sources.has(r.url) && replay.get(r.id).sha256===r.sha256).length,24);
  assert.equal(courses.length,29);
  assert.equal(readings.length,119);
});

test('A shared domain, changed digest or unrelated reading cannot transfer evidence',()=>{
  const work=triage();
  assert.equal(work.find(r=>r.unitid==='104151').readings,4);
  assert.equal(work.find(r=>r.unitid==='483124').readings,0);
  assert.equal(work.filter(r=>r.status==='shared_exam' && !r.readings).length,6);
  const edit=(key,change)=>courses.map(r=>r.course===key?{...r,...change}:r);
  assert.throws(()=>triage(edit('asucampus-301-s13',{slug:'weber'})));
  assert.throws(()=>triage(edit('tlu-131-f17',{sha256:'0'.repeat(64)})));
  assert.throws(()=>triage(courses,[{...readings[0],source:courses.at(-1).source},...readings.slice(1)]));
});

test('Separate alternative texts, schedule selections, references and listings',()=>{
  const forCourse=key=>readings.filter(r=>r.course===key);
  const choices=key=>forCourse(key).filter(r=>r.status.startsWith('Choose one'));
  assert.equal(choices('asucampus-301-s13').length,2);
  for(const key of ['ballstate-461-s26','ballstate-150-s26']) assert.equal(choices(key).length,3);
  assert.deepEqual(forCourse('oxy-205-f21').filter(r=>r.author==='William Cronon')
    .map(r=>r.status),['Required text','Recommended reading']);
  assert.equal(readings.filter(r=>/^(Optional|Strongly recommended|Recommended|Suggested)/.test(r.status)).length,6);
  assert.equal(readings.filter(r=>/listing|Listed text/.test(r.status)).length,6);
  assert.equal(readings.filter(r=>/^(Required|Assigned)/.test(r.status)).length,99);
  assert.equal(forCourse('wilmington-130-f26').find(r=>r.author==='Frederick Douglass').portion,
    'Chapters 1–7, pp. 4–36 and chapters 8–11, pp. 37–89.');
});
