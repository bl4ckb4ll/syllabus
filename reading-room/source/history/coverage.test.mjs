import counts from './snapshot.json' with {type:'json'};
import assert from 'node:assert/strict';
import test from 'node:test';
import {reportingUnits} from './coverage.mjs';
import {national,collections,later} from './national.mjs';
import {rows,data} from './intake.mjs';

const list = rows(data+'history-coverage.tsv');
const programs = list.filter(r=>r.report !== 'no_row');
const read = file => rows(national+file+'.tsv');
const readings = rows(data+'degree-path-readings.tsv');
const newRows = readings.filter(b=>b.provenance.startsWith(national) && !b.provenance.startsWith(later));

test('retain both annual hostnames, separate campuses and strongest reporting status',()=>{
  const first = {unitid:'1',domain:'one.edu',status:'second_only',institution:'A'};
  const next = {...first,domain:'shared.edu',status:'zero'};
  const units = reportingUnits([[first],[next,{...next,unitid:'2',status:'first'}]]);
  assert.deepEqual([...units.get('1').domains],['one.edu','shared.edu']);
  assert.equal(units.get('1').report,'second_only');
  assert.equal(units.get('2').report,'first');
  assert.equal(units.size,2);
});

test('directory, domain leads and reviewed reading counts remain distinct',()=>{
  assert.equal(new Set(list.map(r=>r.unitid)).size,6167);
  assert.equal(programs.length,1252);
  assert.equal(programs.filter(r=>!['GU','PR'].includes(r.state)).length,1245);
  assert.equal(programs.filter(r=>r.batches).length,1252);
  assert.deepEqual(['first','second_only','zero'].map(s=>programs.filter(r=>r.report===s).length),[1200,6,46]);
  assert.equal(programs.filter(r=>r.path).length,counts.frame.schools);
  assert.equal(programs.filter(r=>!r.path && +r.web + +r.portal + +r.cc_urls).length,counts.leads);
  assert.equal(list.filter(r=>r.path).length,counts.directory.schools);
  assert.equal(list.reduce((n,r)=>n+Number(r.readings),0),counts.directory.counts[1]);
  assert.equal(list.reduce((n,r)=>n+Number(r.courses),0),counts.slots);
  assert.equal(list.find(r=>r.unitid==='166683').report,'second_only');
  const missing = list.find(r=>r.unitid==='176044');
  assert.ok(missing.report==='no_row' && +missing.readings>0);
  for (const r of list) {
    assert.equal(!!r.path,+r.readings>0);
    if (r.lead) assert.match(r.lead,/^https:\/\//);
  }
});

test('each reviewed PDF from the ranked sample agrees with its receipt',()=>{
  const pdf = new Map(read('discovery/receipts').map(r=>[r.url,r]));
  const sections=collections.flatMap(name=>read(name+'/courses'));
  assert.equal(sections.length,120);
  const sampled = sections.filter(s=>pdf.has(s.source));
  assert.equal(sampled.length,56);
  for (const row of sampled) {
    assert.equal(pdf.get(row.source).result,'text_extracted');
    assert.equal(pdf.get(row.source).sha256,row.sha256,row.source);
  }
  assert.equal(newRows.length,416);
  assert.deepEqual(newRows.filter(r=>r.path.startsWith('colostate-') && r.title==='The American Yawp')
    .map(r=>r.status),['Required textbook','Reference textbook']);
});

test('title and creator reviews are supported by receipts and separate from ISBN links',()=>{
  const copies=read('access/copies');
  const archive=rows(data+'degree-path-archive.tsv').filter(r=>newRows.some(b=>b.id===r.reading));
  const receipts=read('access/title-receipts');
  assert.equal(archive.length,37);
  assert.equal(copies.length,139);
  assert.equal(receipts.length,copies.length);
  assert.equal(new Set([...archive,...copies].map(r=>r.reading)).size,174);
  for (const receipt of receipts) {
    const row=newRows.find(b=>b.id===receipt.reading);
    assert.equal(row.title,receipt.assigned_title);
    assert.equal(row.author,receipt.author);
    assert.match(receipt.batch_hash,/^[0-9a-f]{64}$/);
    const copy=copies.find(c=>c.reading===row.id && c.url==='https://archive.org/details/'+receipt.identifier);
    assert.ok(copy && copy.detail.includes(receipt.access),row.id);
  }
});
