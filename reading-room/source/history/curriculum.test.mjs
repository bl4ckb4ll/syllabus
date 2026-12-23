import counts from './snapshot.json' with {type:'json'};
import assert from 'node:assert/strict';
import test from 'node:test';
import {rows, data} from './intake.mjs';
import {expansion} from './national.mjs';
import {checkOutline, checkMatch, assigned, nationalFrame} from './curriculum.mjs';

const file = name=>rows(expansion+'requirements/'+name+'.tsv');
const table = name=>rows(data+name+'.tsv');
const index = table('history-index');
const directory = table('history-coverage');
const majors = new Map(file('majors').map(r=>[r.unitid,r]));
const rule = r=>['indexed','direct','retained'].includes(r.major);
const total = (values,key)=>values.reduce((n,r)=>n+Number(r[key]),0);
const find = id=>index.find(r=>r.unitid===id);
const books = table('degree-path-readings');
const courses = new Map(table('degree-path-courses').map(r=>[r.course,r]));

test('US positive completions, full frame and earlier nonreporter stay separate',()=>{
  assert.equal(index.length,counts.directory.units);
  assert.equal(new Set(index.map(r=>r.unitid)).size,index.length);
  const us=index.filter(r=>r.frame==='positive_us');
  assert.deepEqual(us,directory.filter(nationalFrame).map(r=>find(r.unitid)));
  assert.equal(us.length,1199);
  assert.equal(us.filter(r=>r.report==='second_only').length,6);
  assert.equal(index.filter(r=>r.frame==='zero').length,46);
  assert.equal(index.filter(r=>r.frame==='territory').length,7);
  assert.equal(find('176044').frame,'outside');
  assert.equal(find('166683').frame,'positive_us');
  assert.equal(find('240754').frame,'territory');
  assert.equal(new Set(us.filter(rule).map(r=>r.state)).size,51);
  assert.deepEqual(['direct','indexed','retained','plan','missing'].map(k=>us.filter(r=>r.major===k).length),
    [252,25,9,6,907]);
  assert.deepEqual(us.filter(rule).length,286);
  assert.equal(us.filter(r=>r.path).length,counts.national.schools);
  assert.equal(us.filter(r=>+r.assigned).length,counts.national.explicit);
  assert.equal(us.filter(r=>rule(r)&&+r.assigned).length,counts.national.both);
  assert.equal(us.filter(r=>+r.assigned_in_matched_courses).length,counts.national.matched);
  assert.deepEqual(['sections','readings','assigned','assigned_in_matched_courses'].map(k=>total(us,k)),
    counts.national.counts);
  assert.deepEqual(['sections','readings','assigned','assigned_in_matched_courses'].map(k=>total(index,k)),
    counts.directory.counts);
  assert.equal(total(index,'sections'),new Set(books.map(b=>b.course)).size);
});

test('the original 138 include plans, unresolved catalogs and host-only leads',()=>{
  const pending=rows(expansion+'recovery/triage.tsv').map(r=>find(r.unitid));
  assert.equal(pending.length,138);
  assert.equal(pending.filter(rule).length,126);
  assert.equal(pending.filter(r=>r.major==='plan').length,6);
  assert.deepEqual(new Set(pending.filter(r=>r.major==='missing').map(r=>r.unitid)),
    new Set(file('holds').map(r=>r.unitid)));
  assert.equal(pending.filter(r=>r.path).length,counts.priority.schools);
  assert.equal(pending.filter(r=>+r.assigned).length,counts.priority.explicit);
  assert.equal(total(pending,'assigned'),counts.priority.counts[2]);
  assert.equal(find('104151').readings,'4');
  assert.equal(find('483124').readings,'0');
  assert.equal(majors.get('104151').url,majors.get('483124').url);
  assert.equal(Number(find('203465').readings),counts.stark[0]);
  assert.equal(Number(find('203465').assigned),counts.stark[1]);
  assert.equal(find('203517').frame,'positive_us');
});

test('revisit all citations, retain failures and distinguish prior evidence',()=>{
  const sources=file('sources');
  assert.equal(sources.length,295);
  assert.deepEqual(new Set(sources.map(r=>r.url)),new Set([...majors.values()].map(r=>r.url.split('#')[0])));
  const archive=majors.get('108092');
  assert.match(archive.notes,/CC-MAIN-2026-51/);
  assert.equal(sources.find(r=>r.url===archive.url).observation,'unavailable');
  assert.match(archive.sha256,/^[0-9a-f]{64}$/);
  const college=majors.get('203517');
  for (const edit of [{institution:'Kent State University at Stark'},{program:'History minor'},
    {program:'General education History'},{required:''},{url:'javascript:alert(1)'},{sha256:''}]) {
    assert.throws(()=>checkOutline({...college,...edit},find(college.unitid)));
  }
});

test('choice, conditional track, prescription and general education have different evidence',()=>{
  const links=table('history-matches');
  const byId = id=>links.find(m=>m.course===id);
  assert.equal(links.length,counts.placements);
  assert.equal(byId('tlu-131-f17').role,'dual');
  assert.equal(byId('cudenver-1400-24').role,'general');
  assert.equal(find('126562').assigned_in_matched_courses,'0');
  assert.equal(byId('northwestern-250-2-w14').role,'other_track');
  assert.equal(byId('kent-dnhvy4uso').role,'required');
  assert.equal(byId('kent-8m5qs198c').role,'choice');
  const stark=byId('kent-pxh4cg2gd');
  const section=courses.get(stark.course);
  const outline=majors.get(stark.unitid);
  assert.throws(()=>checkMatch(stark,'203517',outline,section));
  assert.throws(()=>checkMatch(stark,stark.unitid,{...outline,scope:'plan'},section));
  assert.throws(()=>checkMatch(stark,stark.unitid,outline,{...section,code:'HIST 32050 001'}));
  assert.throws(()=>checkMatch({...stark,source:'section'},stark.unitid,outline,section));
  assert.equal(total(links.filter(m=>m.role!=='general'),'assigned'),counts.directory.counts[3]);
  for(const link of links) assert.equal(+link.readings,books.filter(b=>b.course===link.course).length);
});

test('one assigned portion suffices, a listing or shared reference alone does not',()=>{
  const labels = new Map(file('labels').map(r=>[r.status,r.classification]));
  const portions = new Map(file('portions').map(r=>[r.id,r]));
  const accepted = b=>assigned(b,courses.get(b.course),labels,portions);
  assert.equal(accepted(books.find(b=>b.id==='g100fa20-grinnell-l004')),true);
  assert.equal(books.filter(b=>b.course==='yale-hist-s268j-su25' && accepted(b)).length,9);
  assert.equal(books.filter(b=>b.course==='yale-hist-s2252-su26' && accepted(b)).length,0);
  for (const status of ['optional','recommended','required bookstore adoption','Required in course schedule',
    'Reference textbook','Choose one of two','planned','listed']) assert.equal(assigned({status},{term:'Fall 2026'},labels),false);
  assert.equal(assigned({status:'required'},{term:'Spring 2027'},labels),false);
  assert.throws(()=>assigned({status:'new label'},{term:'Fall 2026'},labels));
});
