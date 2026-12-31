// Intake from refreshed anonymous public results only. Index hits do not assert assignments.
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {rows} from '../../../reading-room/source/history/intake.mjs';
import {candidates} from '../../../reading-room/source/history/discover-history-syllabi.mjs';
import {before,here,compare} from '../portals/review.mjs';
import {discover} from '../../2026-12-18-history/portals/portals.mjs';
import {hash,review} from '../../2026-12-18-history/followup/review.mjs';

export function pending() {
  const changes = new Map(rows(here+'index-changes.tsv').map(r=>[r.course,r]));
  const original = rows(before+'sections.tsv');
  const queue = rows(here+'reconciliation.tsv').filter(r=>r.decision==='unreviewed').map(r=>{
    const old = original[Number(r.original_line)-2];
    assert.equal(r.course,old.course);
    assert.equal(old.status,'index only');
    const edit=changes.get(old.course);
    if (edit) {
      assert.equal(old.slug,'tamucc');
      assert.equal(edit.code,old.code);
      assert.equal(edit.term,old.term);
      assert.equal(old.title,'U.S. HISTORY TO 1865');
      assert.equal(edit.title,'US HISTORY to 1865');
    }
    return {...old,title:edit?.title??old.title,id:hash(old.source).slice(0,12)};
  });
  for (const field of ['id','course','source']) assert.equal(new Set(queue.map(r=>r[field])).size,894);
  assert.equal(queue.length,894);
  return queue;
}
export function tsv(rows) {
  return rows.map(row=>row.map(value=>{
    assert.doesNotMatch(String(value),/[\t\r\n]/);
    return value;
  }).join('\t')).join('\n')+'\n';
}
export async function acquire(cache, research=false) {
  const queue=pending(), groups=Map.groupBy(queue,t=>t.slug);
  const targets=rows(before+'targets.tsv');
  const todo=[...targets].sort((a,b)=>(groups.get(b.slug)?.length||0)-(groups.get(a.slug)?.length||0));
  const pages=new Map(), receipts=new Map();
  mkdirSync(cache,{recursive:true,mode:0o700});
  async function get(url,filename) {
    const path=join(cache,filename);
    if (!research || existsSync(path)) return readFileSync(path);
    const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});
    if (!res.ok) throw Error('HTTP '+res.status+' '+url);
    const body=Buffer.from(await res.arrayBuffer());
    JSON.parse(body);
    writeFileSync(path,body,{mode:0o600,flag:'wx'});
    return body;
  }
  async function worker() {
    while (todo.length) {
      const target=todo.shift();
      const result=await discover(target,get);
      pages.set(target.slug,result.pages);
      const current=new Map(result.sections.map(s=>[s.course,s]));
      let last=0;
      for (const item of groups.get(target.slug)??[]) {
        const {course,source,id}=item;
        const verdict=compare(item,current.get(course));
        if (verdict!=='same listing') {
          receipts.set(course,[course,verdict,'-',0,source]);
          continue;
        }
        const path=join(cache,id+'.raw');
        if (research && !existsSync(path)) {
          await delay(Math.max(0,last+850-Date.now()));
          last=Date.now();
        }
        const doc=await review(source,cache,research?'research':'offline');
        assert.equal(doc.id,id);
        let blocks=0;
        if (doc.status==='extracted') {
          assert.equal(doc.format,'html',course);
          const hits=candidates(readFileSync(path,'utf8'));
          blocks=hits.filter(h=>!/^Instructor Information$/i.test(h.heading)).length;
        }
        receipts.set(course,[course,doc.status,doc.sha256,blocks,source]);
      }
    }
  }
  await Promise.all(Array.from({length:10},worker));
  return {
    'portal-index.tsv':tsv([['slug','unitid','school','prefix','requested_term','page','returned','total','public_candidates','sha256','source'],
      ...targets.flatMap(t=>pages.get(t.slug))]),
    'receipts.tsv':tsv([['course','status','sha256','blocks','source'],...queue.map(r=>receipts.get(r.course))])
  };
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [cache,mode='verify',output]=process.argv.slice(2);
  assert.ok(cache && ['research','offline','verify'].includes(mode));
  if (mode!=='verify') assert.ok(output,'Pass a new output directory');
  const result=await acquire(resolve(cache),mode==='research');
  if (mode==='verify') {
    const inputs=new Map(pending().map(x=>[x.course,x.id]));
    const names=readFileSync(new URL('instructors.tsv',import.meta.url),'utf8').trimEnd().split('\n').slice(1);
    for (const row of names) {
      const [course,instructor,locator]=row.split('\t');
      const line=Number(/^text line (\d+)$/.exec(locator)?.[1]);
      const text=readFileSync(join(cache,inputs.get(course)+'.txt'),'utf8').split('\n')[line-1];
      assert.ok(text?.replace(/\s+/g,' ').includes(instructor),course+' '+locator);
    }
  }
  if (mode!=='verify') mkdirSync(output,{recursive:true});
  for (const [file,text] of Object.entries(result)) {
    if (mode==='verify') assert.ok(text===readFileSync(new URL(file,import.meta.url),'utf8'),file+' differs');
    else writeFileSync(join(output,file),text,{flag:'wx'});
  }
}
