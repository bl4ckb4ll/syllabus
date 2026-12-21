// Rebuild the frozen follow-up cohort independently of the growing public shelf.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {rows,table} from '../../../reading-room/source/history/intake.mjs';
import {national,followup,later} from '../../../reading-room/source/history/national.mjs';
import {allowed,hash,reviewList} from '../../2026-12-18-history/followup/review.mjs';

const read = name => rows(new URL(name+'.tsv', import.meta.url));
const previous = name => rows(later+name+'.tsv');
const index = (list,key) => {
  const keyed = new Map(list.map(r=>[r[key],r]));
  assert.equal(keyed.size,list.length,'Repeated '+key);
  return keyed;
};

export function triage(courses=read('courses'), readings=read('readings')) {
  const units = new Map([2024,2025].flatMap(year=>rows(national+'frame/institutions'+year+'.tsv'))
    .map(r=>[r.unitid,r.institution]));
  const found = new Set(followup.flatMap(f=>previous(f+'/campuses')).map(r=>r.unitid));
  const old = index(previous('receipts'),'url');
  const pending = new Map();
  for (const {unitid,url} of previous('queue')) {
    if (found.has(unitid)) continue;
    if (!pending.has(unitid)) pending.set(unitid,[]);
    pending.get(unitid).push(old.get(url));
  }
  const receipts = read('receipts');
  const current = index(receipts,'url');
  const ids = index(receipts,'id');
  const crawl = index(read('crawl'),'id');
  const review = index(read('review'),'unitid');
  const campuses = index(read('campuses'),'unitid');
  const schools = index(read('schools'),'slug');
  const sections = index(courses,'course');
  const counts = new Map();
  const reached = new Set();
  const assigned = new Set();
  for (const r of receipts) {
    assert.ok(allowed(r.url),r.url);
    assert.equal(hash(r.url).slice(0,12),r.id);
    if (r.status==='extracted') assert.match(r.sha256,/^[a-f0-9]{64}$/);
  }
  for (const r of crawl.values()) {
    assert.ok(ids.has(r.id) && crawl.get(r.seed)?.unitid===r.unitid && pending.has(r.unitid),r.id);
    assert.match(r.capture,/^202612\d{8}$/);
  }
  for (const r of readings) {
    const c=sections.get(r.course);
    assert.ok(c && c.source===r.source.split('#')[0] && r.title && r.status && r.locator,r.course);
    counts.set(r.course,(counts.get(r.course)||0)+1);
  }
  const result=[];
  for(const [unitid,prior] of pending) {
    const institution=units.get(unitid);
    assert.ok(institution,unitid);
    const readable=prior.filter(r=>r.status==='extracted');
    for(const r of readable) assert.equal(current.get(r.url)?.status,'extracted',r.url);
    const candidates=new Set(prior.flatMap(r=>[r.url,r.redirect]).filter(u=>current.has(u)));
    for(const r of crawl.values()) if(r.unitid===unitid) candidates.add(ids.get(r.id).url);
    for(const u of candidates) reached.add(u);
    const changes=readable.filter(r=>r.sha256!==current.get(r.url).sha256);
    const school=campuses.get(unitid);
    const reason=review.get(unitid)?.reason;
    assert.equal(Boolean(reason),Boolean(readable.length && !school),unitid);
    const selected=school ? courses.filter(c=>c.slug===school.slug):[];
    if(school) {
      assert.equal(schools.get(school.slug)?.school,school.school,unitid);
      assert.ok(selected.length,unitid);
    }
    let records=0;
    for (const c of selected) {
      assert.ok(candidates.has(c.source) && counts.has(c.course),c.course);
      const r=current.get(c.source);
      assert.equal(r.status,'extracted');
      assert.equal(r.sha256,c.sha256,c.course);
      assert.ok(!assigned.has(c.course),c.course);
      assigned.add(c.course);
      records+=counts.get(c.course);
    }
    const status=records ? 'readings' : reason || 'no_prior_text';
    const sources=[...new Set(selected.map(c=>current.get(c.source).id))];
    result.push({unitid,institution,prior_urls:prior.length,prior_text:readable.length,
      changed_bytes:changes.length,attempts:candidates.size,status,courses:selected.length,
      readings:records,source_ids:sources.join('|'),
      attempt_ids:[...candidates].map(u=>current.get(u).id).sort().join('|'),prior_ids:prior.map(r=>r.id).join('|')});
  }
  assert.equal(assigned.size,courses.length);
  assert.equal(reached.size,current.size);
  for(const id of [...review.keys(),...campuses.keys()]) assert.ok(pending.has(id),id);
  return result;
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [mode='check',cache]=process.argv.slice(2);
  const data=triage();
  const content=table(Object.keys(data[0]),data);
  const receipts=read('receipts');
  if(mode==='table') process.stdout.write(content);
  else if(mode==='urls') console.log(receipts.map(r=>r.url).join('\n'));
  else if(mode==='check') assert.ok(content===readFileSync(new URL('triage.tsv',import.meta.url),'utf8'),'triage.tsv drift');
  else if(mode==='verify' && cache) {
    const saved=receipts.filter(r=>r.sha256!=='-');
    const replay=await reviewList(saved.map(r=>r.url),cache,'offline');
    assert.deepEqual(replay,saved);
    console.log(saved.length+' cached responses verified');
  } else throw Error('Expected check, table, urls or verify CACHE');
}
