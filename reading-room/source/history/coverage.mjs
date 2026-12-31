// Keep directory membership, discovery and teaching evidence independent.
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
import {root, data, rows, table} from './intake.mjs';
import {national,followup,expansion} from './national.mjs';

const read = name => rows(national + name + '.tsv');
export const statuses = ['first','second_only','zero','no_row'];
export function reportingUnits(annual) {
  const units = new Map();
  for (const year of annual) {
    for (const {unitid, institution, state, city, status, domain} of year) {
      assert.ok(statuses.includes(status));
      const unit = units.get(unitid) || {unitid, domains:new Set(), report:'no_row'};
      Object.assign(unit,{institution,state,city});
      if (domain) unit.domains.add(domain);
      if (statuses.indexOf(status) < statuses.indexOf(unit.report)) unit.report = status;
      units.set(unitid,unit);
    }
  }
  return units;
}

function groupBy(list,key) {
  const groups = new Map();
  for (const row of list) {
    const k = row[key];
    if (!groups.has(k)) groups.set(k,[]);
    groups.get(k).push(row);
  }
  return groups;
}

export function coverage(paths, courses, books) {
  const units = reportingUnits([2024,2025].map(y => read('frame/institutions' + y)));
  const searches = new Map(read('discovery/batches').flatMap(r => r.domains.split('|').map(d => [d,r.batch])));
  const hits = groupBy(read('discovery/hits'),'domain');
  const pdfs = groupBy(read('discovery/receipts'),'domain');
  const crawl = new Map(read('cc-national/output/counts').map(r => [r.unitid,r]));
  const captures = groupBy(read('cc-national/output/candidates'),'unitid');
  const targets = new Map(read('portals/targets').map(r => [r.slug,r.unitid]));
  const portal = groupBy(read('portals/sections').map(r => ({...r,unitid:targets.get(r.slug)})),'unitid');
  const campuses = read('campuses').concat(followup.flatMap(folder=>read('followup/'+folder+'/campuses')),
    rows(expansion+'recovery/campuses.tsv'), rows(expansion+'portals/campuses.tsv'), rows(expansion+'batch/campuses.tsv'));
  const queue = groupBy(read('followup/queue'),'unitid');
  const attempts = new Map(read('followup/receipts').map(r=>[r.url,r]));
  const assigned = new Map(campuses.map(r => [r.unitid,r]));
  assert.equal(assigned.size, campuses.length);
  assert.equal(new Set(campuses.map(r => r.school)).size, campuses.length);
  assert.deepEqual(new Set(campuses.map(r => r.school)), new Set(paths.map(p => p.school)));
  for (const id of assigned.keys()) assert.ok(units.has(id),id);
  const output = [];
  for (const {unitid,institution,state,city,report,domains} of units.values()) {
    const cc = crawl.get(unitid);
    assert.equal(cc.frame === 'reported',report !== 'no_row',unitid);
    const lookup = collection => [...domains].flatMap(d => collection.get(d) || []);
    // Hosts can span campuses. No inferred UNITID gets a course or a reading.
    const batches = [...new Set([...domains].map(d => searches.get(d)).filter(Boolean))];
    if (report !== 'no_row') assert.ok(batches.length, unitid);
    const matches = lookup(hits);
    const urls = new Set(matches.map(r => r.url));
    const extracted = lookup(pdfs).filter(r => r.result === 'text_extracted');
    const pages = portal.get(unitid) || [];
    const campus = assigned.get(unitid);
    const examples = campus ? paths.filter(p => p.school === campus.school) : [];
    for (const path of examples) assert.ok(path.id.startsWith(campus.slug + '-history-'),path.id);
    const ids = new Set(examples.map(p => p.id));
    const courseCount = ids.size ? courses.filter(c => ids.has(c.path)).length : 0;
    const readingCount = ids.size ? books.filter(b => ids.has(b.path)).length : 0;
    const checked = (queue.get(unitid) || []).filter(l=>attempts.has(l.url));
    const text = checked.filter(l=>attempts.get(l.url).status==='extracted');
    const first = text.find(l=>extracted.some(r=>r.url===l.url))?.url || text.find(l=>/syllab/i.test(l.url))?.url ||
      text[0]?.url || extracted[0]?.url || pages[0]?.source ||
      matches.find(m => m.signal.includes('syllabus') && m.signal.includes('course') && m.url.startsWith('https://'))?.url ||
      captures.get(unitid)?.find(m => m.url.startsWith('https://'))?.url;
    output.push({unitid,institution,state,city,report,domains:[...domains].join('|'),batches:batches.join('|'),
      web:urls.size,checked:checked.length,readable:text.length,pdf_attempts:lookup(pdfs).length,extracted:extracted.length,portal:pages.length,
      cc_status:cc.status,cc_urls:cc.total,lead:first || '',path:examples[0]?.id || '',
      courses:courseCount,readings:readingCount});
  }
  return output.sort((a,b)=>Number(a.unitid) - Number(b.unitid));
}

export function projectCoverage(paths,courses,books) {
  const values = coverage(paths,courses,books);
  return {values,file:new URL(data + 'history-coverage.tsv', root),content:table(Object.keys(values[0]),values)};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {file, content} = projectCoverage(...['paths','path-courses','path-readings'].map(s => rows(data + 'degree-' + s + '.tsv')));
  if (process.argv[2] === '--write') writeFileSync(file,content);
  else assert.ok(readFileSync(file,'utf8') === content,'Rebuild history-coverage.tsv');
}
