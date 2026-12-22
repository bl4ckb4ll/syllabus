import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rows,root} from '../../../reading-room/source/history/intake.mjs';
import {isbns} from '../../../reading-room/source/history/discover-archive.mjs';
import {here,before,compare,locate} from './review.mjs';
import {kentCampus,reconcile,report} from './reconcile.mjs';

const tally=(list,field)=>Object.fromEntries(Object.entries(Object.groupBy(list,r=>r[field])).map(([key,items])=>[key,items.length]));

test('every original section has one disposition and all 26 queries have receipts',()=>{
  const ledger=reconcile();
  assert.equal(report(),readFileSync(new URL(here+'reconciliation.tsv',root),'utf8'));
  assert.deepEqual(tally(ledger,'decision'),{'original sample':46,added:35,'individual research':1,unreviewed:894});
  assert.deepEqual(tally(ledger,'listing'),{'same listing':954,'metadata changed':22});
  const pages=rows(here+'portal-index.tsv');
  assert.equal(pages.length,28);
  assert.equal(pages.reduce((sum,p)=>sum+Number(p.returned),0),4222);
  for (const target of rows(before+'targets.tsv')) {
    const selected=pages.filter(p=>p.slug===target.slug);
    assert.ok(selected.length);
    assert.equal(selected.reduce((sum,p)=>sum+Number(p.public_candidates),0),
                 ledger.filter(r=>r.target_unitid===target.unitid).length);
    assert.equal(selected.reduce((sum,p)=>sum+Number(p.returned),0),Number(selected[0].total));
    selected.forEach((p,i)=>{
      assert.equal(Number(p.page),i);
      assert.equal(p.unitid,target.unitid);
      assert.match(p.sha256,/^[a-f0-9]{64}$/);
    });
  }
  const original=rows(before+'sections.tsv');
  for(const c of rows(here+'index-changes.tsv')) {
    const old=original.find(o=>o.course===c.course);
    assert.equal(old.slug,'tamucc');
    assert.equal(old.title,'U.S. HISTORY TO 1865');
    assert.equal(c.title,'US HISTORY to 1865');
    assert.equal(old.term,c.term);
    assert.equal(old.code,c.code);
    assert.equal(ledger.find(r=>r.course===c.course).decision,'unreviewed');
  }
});

test('removed, retitled, rehosted or renumbered documents are ineligible',()=>{
  const s=rows(before+'sections.tsv')[1];
  assert.equal(compare(s,s),'same listing');
  assert.equal(compare(s,undefined),'not relisted');
  for(const field of ['slug','term','title','course','code','source']) {
    assert.equal(compare(s,{...s,[field]:'different'}),'metadata changed');
  }
});

test('Kent section number can identify a reporting unit independently of host',()=>{
  assert.equal(kentCampus('HIST 32050 001'),'203517');
  assert.equal(kentCampus('HIST 32050 600'),'203465');
  for (const code of ['HIST 32050 000','HIST 32050 900','HIST 32050 60','HIST 32050 600 online']) {
    assert.equal(kentCampus(code),'');
  }
  const ranges=rows(here+'kent-sections.tsv');
  assert.equal(kentCampus('HIST 32050 600',[...ranges,...ranges]),'');
  const frame=rows('planning/2026-12-18-history/frame/institutions2025.tsv');
  for (const r of ranges) assert.equal(frame.find(u=>u.unitid===r.unitid).institution,r.institution);
  const ledger=reconcile();
  const stark=ledger.filter(r=>r.kent_hint==='203465');
  assert.equal(stark.length,19);
  assert.equal(stark.filter(r=>r.reviewed_unitid==='203465').length,1);
  assert.ok(stark.every(r=>r.target_unitid==='203517'));
  assert.equal(stark.find(r=>r.decision==='added').course,'kent-pxh4cg2gd');
});

test('reading labels, portions and SHA-linked courses survive the actual shelf build',()=>{
  const books=rows(here+'readings.tsv'), courses=rows(here+'courses.tsv');
  assert.deepEqual(tally(books,'status'),{scheduled:46,listed:42,required:75,optional:2});
  assert.equal(new Set(courses.map(c=>c.slug)).size,11);
  assert.equal(courses.length,35);
  const schools=rows(here+'schools.tsv');
  assert.deepEqual(new Set(schools.map(s=>s.slug)),new Set(courses.map(c=>c.slug)));
  const mapped=[...rows('planning/2026-12-18-history/campuses.tsv'),...rows(here+'campuses.tsv')];
  for (const s of schools) assert.equal(mapped.find(c=>c.slug===s.slug).school,s.school);
  const shelf=rows('reading-room/web/data/degree-path-readings.tsv');
  const printed=new Map(shelf.filter(r=>r.provenance.startsWith(here)).map(b=>[b.id,b]));
  assert.equal(printed.size,books.length);
  for(const [i,b] of books.entries()) {
    assert.ok(b.locator && b.title);
    if(b.isbn) assert.equal(isbns(b.isbn).length,1,b.title);
    const result=printed.get(b.course+'-r'+(i+2));
    const section=courses.find(c=>c.course===b.course);
    assert.equal(result.path,section.slug+'-history-samples');
    assert.equal(result.provenance,here+'readings.tsv#L'+(i+2));
    for (const key of Object.keys(b)) assert.equal(result[key],b[key],key+' for '+b.course);
  }
  const contrast=books.filter(b=>b.course==='kennesaw-bnjau13qc'&&b.author==='Zachary M. Schrag');
  assert.equal(contrast.length,2);
  assert.equal(contrast[0].status,'required');
  assert.equal(contrast[1].status,'optional');
  assert.match(contrast[1].portion,/Chapter 7/);
  const choices=books.filter(b=>b.course==='utoledo-91ste1ieu'&&b.portion.includes('Choose one'));
  assert.deepEqual(tally(choices,'status'),{listed:3});
  assert.deepEqual(books.filter(b=>b.title==='Everyday Stalinism').map(b=>b.portion),
    ['Week 3, introduction, pp. 1–11','Introduction, pp. 1–12']);
});

test('free text and structured block numbers refer to distinct locations',()=>{
  const doc={lines:['','Heading','Free text'],hits:[{heading:'Course Materials',locator:'item 1',candidate:'Cost'}]};
  assert.equal(locate(doc,'Course Materials, text line 3'),'Free text');
  assert.equal(locate(doc,'Course Materials, item 1'),'Cost');
  assert.equal(locate(doc,'Course Materials, text line 4'),undefined);
  assert.equal(locate(doc,'Course Materials, item 3'),undefined);
});
