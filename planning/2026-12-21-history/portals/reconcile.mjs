// Match section evidence to the original public index, keeping the old IDs.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {rows} from '../../../reading-room/source/history/intake.mjs';
import {before,here,compare,methods} from './review.mjs';

const unique = (list,field='course')=>{
  const index = new Map(list.map(r=>[r[field],r]));
  assert.equal(index.size,list.length,'Repeated '+field);
  return index;
};

const ranges=rows(here+'kent-sections.tsv');
export function kentCampus(code, rules=ranges) {
  const section=/^HIST \d+ (\d{3})$/.exec(code)?.[1];
  if (!section) return '';
  const matches=rules.filter(r=>r.first<=section && section<=r.last);
  return matches.length===1 ? matches[0].unitid : '';
}

export function reconcile() {
  const original=rows(before+'sections.tsv');
  const targets=unique(rows(before+'targets.tsv'),'slug');
  const campuses=unique([...rows('planning/2026-12-18-history/campuses.tsv'),
    ...rows(here+'campuses.tsv')],'slug');
  const changes=unique(rows(here+'index-changes.tsv'));
  const samples=unique(rows(before+'courses.tsv'));
  const added=unique(rows(here+'courses.tsv'));
  const receipts=unique(rows(here+'receipts.tsv'));
  const held=unique(rows(here+'holds.tsv'));
  const books=rows(here+'readings.tsv');
  const shelf=rows('reading-room/web/data/degree-path-courses.tsv');
  const entries=rows('reading-room/web/data/degree-path-readings.tsv');
  const oldBooks=entries.filter(b=>!b.provenance.startsWith(here) && !b.provenance.startsWith('planning/2026-12-21-history/batch/'));
  const linked=new Set(oldBooks.map(b=>b.course));
  const prior=shelf.filter(c=>linked.has(c.course));
  const byId=unique(prior);
  const bySource=new Map(prior.map(c=>[c.source,c]));
  const bySlot=new Map(prior.map(c=>[[c.path,c.term,c.code].join('\t'),c]));
  const readingSources=new Set(oldBooks.map(r=>r.source));
  const index=unique(original);
  unique(original,'source');
  for (const map of [samples,added,held,receipts]) for (const id of map.keys()) assert.ok(index.has(id),id);
  for (const c of changes.values()) assert.equal(index.has(c.course),c.change!=='new listing');
  const counts=new Map();
  for (const b of books) {
    assert.equal(added.get(b.course)?.source,b.source,b.course);
    counts.set(b.course,(counts.get(b.course)??0)+1);
  }
  return original.map((s,i)=>{
    const {slug,course,source,status}=s;
    const target_unitid=targets.get(slug).unitid;
    const kent_hint=slug==='kent' ? kentCampus(s.code) : '';
    const campus=added.get(course)?.slug ?? slug;
    const priorSection=bySlot.get([campus+'-history-samples',s.term,s.code].join('\t'));
    const old=byId.get(course) ?? bySource.get(source) ?? priorSection;
    const change=changes.get(course)?.change ?? 'same listing';
    const sample=samples.get(course);
    const receipt=receipts.get(course);
    const hold=held.get(course);
    const current=added.get(course);
    assert.equal(Boolean(sample),status==='sampled',course);
    assert.equal(Boolean(receipt),!sample && change==='same listing' && methods(s),course);
    assert.equal(Number(Boolean(current))+Number(Boolean(hold)),Number(Boolean(receipt)),course);
    if (sample) {
      assert.equal(compare(s,{...sample,title:sample.title.replace(/\s+/g,' ')}),'same listing',course);
      assert.equal(old?.source,source,course);
    }
    if (receipt) {
      assert.equal(receipt.source,source);
      assert.equal(receipt.status,'extracted');
      assert.match(receipt.sha256,/^[0-9a-f]{64}$/);
    }
    if (current) {
      // The host identifies the document. Section 600 at kent belongs to Stark.
      assert.equal(compare({...s,slug:campus},current),'same listing',course);
      assert.equal(current.sha256,receipt.sha256,course);
      assert.ok(counts.get(course),course);
      assert.ok(!old && !readingSources.has(source),'Duplicate reading section '+course);
    }
    const decision=sample ? 'original sample' : old || readingSources.has(source) ? 'already covered' :
      current ? 'added' : hold?.disposition ?? 'unreviewed';
    const reviewed_unitid=sample || current ? campuses.get(campus).unitid : '-';
    if (reviewed_unitid!=='-') assert.equal(reviewed_unitid,slug==='kent'?kent_hint:target_unitid,course);
    return {course,original_line:i+2,target_unitid,kent_hint:kent_hint||'-',reviewed_unitid,
      listing:change,decision,new_readings:counts.get(course)??0};
  });
}

export function report() {
  const result=reconcile();
  return [Object.keys(result[0]),...result.map(r=>Object.values(r))].map(r=>r.join('\t')).join('\n')+'\n';
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) process.stdout.write(report());
