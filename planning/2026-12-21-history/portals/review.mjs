// Revisit public sections by portal host and document ID, never by course title.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {discover} from '../../2026-12-18-history/portals/portals.mjs';
import {reviewList,textOf} from '../../2026-12-18-history/followup/review.mjs';
import {rows} from '../../../reading-room/source/history/intake.mjs';
import {candidates} from '../../../reading-room/source/history/discover-history-syllabi.mjs';

export const before = 'planning/2026-12-18-history/portals/';
export const here = 'planning/2026-12-21-history/portals/';
export const methods = s => /method|seminar|historian|historiograph|capstone|research|writing.*hist/i.test(s.title);

export function compare(old, current) {
  if (!current) return 'not relisted';
  return ['course','term','title','code','slug','source'].every(k=>current[k] === old[k])
    ? 'same listing' : 'metadata changed';
}

export async function refresh(cache) {
  const old = rows(before+'sections.tsv');
  const current = new Map();
  const pages = [];
  for (const target of rows(before+'targets.tsv')) {
    const result = await discover(target, (_,file)=>readFileSync(join(cache,file)));
    pages.push(...result.pages);
    for (const section of result.sections) current.set(section.course,section);
  }
  const changes = [];
  const selected = [];
  for (const section of old) {
    const live = current.get(section.course);
    const status = compare(section,live);
    if (status !== 'same listing') changes.push([section.course,status,live?.code ?? '',live?.title ?? '',live?.term ?? '']);
    else if (section.status==='index only' && methods(section)) selected.push(section);
    current.delete(section.course);
  }
  for (const s of current.values()) changes.push([s.course,'new listing',s.code,s.title,s.term]);
  return {pages,changes,selected};
}

export async function documents(cache, selected, mode) {
  const results = await reviewList(selected.map(s=>s.source),cache,mode);
  return results.map((result,i)=>{
    const {id,status,sha256,url}=result;
    const {course,source}=selected[i];
    assert.equal(url, source);
    let hits=[], lines=[];
    if (status==='extracted') {
      const body = readFileSync(join(cache,id+'.raw'),'utf8');
      hits=candidates(body).filter(h=>!/^Instructor Information$/i.test(h.heading));
      lines=textOf(body,'html').split('\n');
    }
    return {course,source,status,sha256,hits,lines};
  });
}

export function locate(doc, locator) {
  const line=/^(Course Materials|Schedule), text line (\d+)$/.exec(locator);
  if (line) return doc.lines[Number(line[2])-1]?.trim();
  return doc.hits.find(h=>h.heading+', '+h.locator===locator)?.candidate;
}

function verify(docs) {
  const byCourse=new Map(docs.map(d=>[d.course,d]));
  const pinned=rows(here+'receipts.tsv');
  assert.equal(pinned.length,docs.length);
  for (const {course,source,status,sha256,blocks} of pinned) {
    const doc=byCourse.get(course);
    assert.ok(doc,course);
    assert.deepEqual([doc.source,doc.status,doc.sha256,doc.hits.length],
                     [source,status,sha256,Number(blocks)],course);
  }
  for (const {course,locator} of rows(here+'readings.tsv')) {
    assert.ok(locate(byCourse.get(course),locator),course+' '+locator);
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [cache,mode='offline']=process.argv.slice(2);
  assert.ok(cache && ['research','offline','inspect','changes','pages','verify'].includes(mode));
  const {selected,pages,changes}=await refresh(cache);
  const print = row=>console.log(row.join('\t'));
  if (mode==='pages') {
    console.log('slug\tunitid\tschool\tprefix\trequested_term\tpage\treturned\ttotal\tpublic_candidates\tsha256\tsource');
    pages.forEach(print);
  } else if (mode==='changes') {
    console.log('course\tchange\tcode\ttitle\tterm');
    changes.forEach(print);
  } else {
    const docs=await documents(cache,selected,mode);
    if (mode==='verify') {
      assert.deepEqual(pages.map(p=>p.map(String)),rows(here+'portal-index.tsv').map(r=>Object.values(r)));
      assert.deepEqual(changes,rows(here+'index-changes.tsv').map(r=>Object.values(r)));
      verify(docs);
    } else if (mode==='inspect') {
      console.log('course\tlocator\tcandidate');
      for (const d of docs) for (const h of d.hits) print([d.course,h.heading+', '+h.locator,h.candidate]);
    } else {
      console.log('course\tstatus\tsha256\tblocks\tsource');
      for (const d of docs) print([d.course,d.status,d.sha256,d.hits.length,d.source]);
    }
  }
}
