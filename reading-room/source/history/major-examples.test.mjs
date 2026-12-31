import counts from './snapshot.json' with {type:'json'};
import assert from 'node:assert/strict';
import test from 'node:test';
import {rows,data} from './intake.mjs';
import {later} from './national.mjs';
import {validateSlots} from './major-examples.mjs';

const table = name => rows(data+name+'.tsv');
const books = table('degree-path-readings').filter(b=>b.provenance.startsWith(later));
const courses = table('degree-path-courses');
const arkansas = rows(later+'local/slots.tsv');
const tennessee = rows(later+'chattanooga/slots.tsv');

test('History paths preserve required order, credit balance and unfilled places',()=>{
  const covered = new Set(books.map(r=>r.course));
  for (const [slug,path,slots,count] of [
    ['uam','uam-history-2023',arkansas,11],['utc','utc-history-2016',tennessee,10]
  ]) {
    validateSlots(slug,slots);
    const selected = courses.filter(c=>c.path===path);
    assert.deepEqual(selected.map(c=>c.course),slots.map(s=>s.course));
    assert.equal(selected.filter(c=>covered.has(c.course)).length,count);
    assert.deepEqual(table('degree-path-gaps').filter(g=>g.path===path).map(g=>g.course),
      slots.filter(s=>s.gap!=='-').map(s=>s.course));
    for (const s of slots) assert.equal(covered.has(s.course),s.gap==='-');
  }
  const change = (slots,index,edit) => slots.map((s,i)=>i===index?{...s,...edit}:s);
  assert.throws(()=>validateSlots('uam',change(arkansas,5,{area:'Non-American'})));
  assert.throws(()=>validateSlots('uam',change(arkansas,4,{order:'3'})));
  assert.throws(()=>validateSlots('utc',change(tennessee,1,{course:'utc-1110'})));
  assert.throws(()=>validateSlots('utc',change(tennessee,4,{area:'US'})));
  assert.throws(()=>validateSlots('utc',change(tennessee,8,{area:'Europe'})));
  assert.throws(()=>validateSlots('utc',change(tennessee,8,{level:'2000'})));
  assert.deepEqual(courses.filter(c=>c.path==='utc-history-alternatives').map(c=>c.course).sort(),
    ['utc-2010','utc-2020']);
});

test('regional coverage counts institutions once and excludes empty slots from section evidence',()=>{
  assert.equal(books.length,644);
  const ids = new Set(books.map(b=>b.course));
  assert.equal(ids.size,157);
  const active = table('history-coverage').filter(r=>r.path);
  assert.equal(active.length,counts.directory.schools);
  const states = new Set(active.map(r=>r.state));
  assert.equal(states.size,53);
  for (const region of ['GU','PR','DC']) assert.ok(states.has(region));
  const paths = table('degree-paths');
  assert.equal(new Set(paths.filter(p=>p.kind!=='collection').map(p=>p.school)).size,11);
  const seen = new Set(books.map(b=>b.path));
  assert.equal(new Set(paths.filter(p=>seen.has(p.id)).map(p=>p.school)).size,86);
});

test('the edition ledger and the published links agree for each reading',()=>{
  const decisions = rows(later+'access/review.tsv');
  const isbn = table('degree-path-archive');
  const titles = table('degree-path-copies').filter(r=>r.url.startsWith('https://archive.org/details/'));
  const phone = new Set(table('phone-links').map(r=>r.id));
  assert.equal(decisions.length,books.length);
  assert.deepEqual(new Set(decisions.map(r=>r.reading)),new Set(books.map(r=>r.id)));
  assert.equal(decisions.filter(d=>d.accepted!=='-').length,399);
  let count=0;
  for (const d of decisions) {
    const links = [...isbn.filter(r=>r.reading===d.reading).map(r=>r.identifier),
      ...titles.filter(r=>r.reading===d.reading).map(r=>r.url.split('/').at(-1))];
    count+=links.length;
    assert.deepEqual(links.sort(),d.accepted==='-'?[]:d.accepted.split('|').sort(),d.reading);
  }
  assert.equal(count,402);
  assert.equal(books.filter(r=>phone.has(r.id)).length,24);
  const cronon = books.find(r=>r.id==='unm-491-fa16-r2');
  assert.equal(cronon.isbn,'');
  assert.match(cronon.locator,/9780142002407 identifies Neighbors/);
});
