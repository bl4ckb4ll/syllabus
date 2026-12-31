// Run from the repository root. Raw course materials and candidate output belong
// in the private research cache. Only reviewed bibliographic decisions are public.
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const repo = path=>pathToFileURL(resolve(path)).href;
const {hash,textOf}=await import(repo('planning/2026-12-18-history/followup/review.mjs'));
const {candidates}=await import(repo('reading-room/source/history/discover-history-syllabi.mjs'));
const {rows,table}=await import(repo('reading-room/source/history/intake.mjs'));

const clean = s=>s.replace(/\s+/g,' ').trim();
const queue = rows('planning/2026-12-21-history/portals/reconciliation.tsv').filter(s=>s.decision==='unreviewed');
const before = rows('planning/2026-12-18-history/portals/sections.tsv');
const sections = queue.map(({course,original_line})=>{
  const section=before[Number(original_line)-2];
  assert.equal(section.course,course);
  return section;
});

export function extract(html) {
  const hits = /<h2\b[^>]*>[\s\S]*?<\/h2>/i.test(html)?candidates(html):[];
  const blocks=hits.filter(h=>!/^Instructor Information$/i.test(h.heading)).map(({heading,locator,candidate})=>
    ({locator:clean(heading+', '+locator),candidate:clean(candidate)}));
  const lines=textOf(html,'html').split('\n').map((s,j)=>({locator:'text line '+(j+1),candidate:clean(s)})).filter(l=>l.candidate);
  return {blocks,lines};
}

export function locate(doc,locator) {
  const line=/(?:^|, )text line (\d+)$/.exec(locator);
  const list=line?doc.lines:doc.blocks;
  const key=line?'text line '+line[1]:locator;
  return list.filter(b=>b.locator===key).map(b=>b.candidate);
}

export function* documents(cache) {
  for(const {course,source} of sections) {
    const path=resolve(cache,hash(source).slice(0,12)+'.raw');
    if(!existsSync(path)) continue;
    const raw=readFileSync(path);
    yield {course,source,sha256:hash(raw),...extract(raw.toString('utf8'))};
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [cache,mode='blocks']=process.argv.slice(2);
  assert.ok(cache && ['blocks','lines','items','counts'].includes(mode),'node extract.mjs CACHE [blocks|lines|items|counts]');
  const fields=mode==='counts'?['course','sha256','blocks','items','lines','source']:['course','locator','candidate','source'];
  console.log(fields.join('\t'));
  for(const {course,source,sha256,blocks,lines} of documents(cache)) {
    const items=blocks.filter(h=>/, item \d+$/.test(h.locator));
    const records=mode==='counts'?[{blocks:blocks.length,items:items.length,lines:lines.length,sha256}]:{blocks,lines,items}[mode];
    for(const hit of records) {
      const row={course,source,...hit};
      console.log(fields.map(k=>row[k]).join('\t'));
    }
  }
}
