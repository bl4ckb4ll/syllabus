// Intersection of CDX URL metadata with both annual institution directories.
// A match is a lead, never a verified syllabus, book list or major.
import assert from 'node:assert/strict';
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {pointer} from '../../../reading-room/source/history/history-cdx.mjs';
import {index, plan, readRange, crawl} from './cc-ranges.mjs';
import {summary} from './cc-extract.mjs';

function table(file) {
  const [header,...lines] = readFileSync(file,'utf8').trimEnd().split(/\r?\n/);
  const fields = header.split('\t');
  return lines.map(line => {
    const values = line.split('\t');
    assert.equal(values.length,fields.length);
    return Object.fromEntries(fields.map((key,i)=>[key,values[i]]));
  });
}
function output(file, columns, rows) {
  const keys = columns.split(' ');
  writeFileSync(file, [keys.join('\t'),...rows.map(row => keys.map(key => {
    assert.ok(row[key] !== undefined && !/[\r\n\t]/.test(row[key]), key);
    return row[key];
  }).join('\t'))].join('\n')+'\n');
}

export function directory(rows) {
  const campuses = new Map(), domains = new Map();
  for (const row of rows) {
    assert.ok(/^\d{6}$/.test(row.unitid));
    const campus = campuses.get(row.unitid) || {unitid:row.unitid, domains:new Set(),
      reported:false, captured:0, links:new Map()};
    campuses.set(row.unitid,campus);
    campus.reported ||= row.status !== 'no_row';
    if (!row.domain.endsWith('.edu')) continue;
    // Drop generic front-door hosts. Preserve campus-specific subdomains
    // such as hilo.hawaii.edu and newark.osu.edu.
    const domain = row.domain.replace(/^(?:www\d*|web|new|go|wp|wwwcp)\.(?=[^.]+\.edu$)/, '');
    campus.domains.add(domain);
    if (!domains.has(domain)) domains.set(domain,new Set());
    domains.get(domain).add(campus);
  }
  function match(host) {
    let name = host;
    while (name.includes('.')) {
      if (domains.has(name)) return domains.get(name);
      name = name.slice(name.indexOf('.') + 1);
    }
    return [];
  }
  return {campuses, match};
}

export function kindOf(raw) {
  const url = new URL(raw);
  if (!url.hostname.endsWith('.edu')) return;
  // Ignore private redirect parameters and user-specific resources.
  if (url.search && !/^\?(?:lookup|syllabus|course|c|code)=(?:hist|his|hst|amh|euh|afh|lah|woh|ash)\d{3,5}$/i.test(url.search)) return;
  let s;
  try { s = decodeURIComponent(url.hostname + url.pathname + url.search).toLowerCase(); }
  catch { return; }
  if (/(?:art|natural|oral|medical|music|church)[-_.+ ]*history|(?:screenshot|screen[-_ ]shot)|\/robots\.txt|\/(?:cv|past-grantees|graduate-program|graduate|catalogs?|news|news-events|events?|login)\//.test(s)) return;
  if (url.hostname === 'ocw.mit.edu') {
    // 21H is History. HST at MIT is Health Sciences and Technology.
    if (!s.includes('/courses/21h-')) return;
    if (s.endsWith('/pages/syllabus/')) return 'history_syllabus';
    if (s.endsWith('/pages/readings/')) return 'history_readings';
    return;
  }
  // Most departments use a three- to five-digit number. A bare calendar
  // year in an archive path or a report title is not a course code.
  const code = /(?:^|[^a-z])(?:hist(?:ory)?|his|hst|amh|euh|afh|lah|woh|ash)[._+ /-]*(?!(?:19|20)\d\d(?!\d))[1-9]\d{2,4}(?!\d)/.test(s);
  const department = /(?:^|[./])(?:hist|history)(?:[./]|-and-government|-history|[-_]syllab|$)/.test(s);
  if (!code && !department) return;
  if (/syllab|(?:\d|[._-])syl[.-]/.test(s)) return 'history_syllabus';
  if (code && /\/(?:readings|reading[-_]?list)(?:[\/.]|$)/.test(s)) return 'history_readings';
  if (code && /\.(?:pdf|docx?|rtf|txt)$/.test(s) &&
      !/assessment|tenure|checklist|degreeaudit|newsletter|assassination|lab\.|engineering|\.engr\.|\b(?:data|media|press|bio)resources\./.test(s)) return 'course_file';
}

function report(dir, counts, pointers, receipts) {
  const out = name => join(dir,name);
  const numbers = new Map();
  const links = [];
  const totals = [];
  for (const campus of [...counts.values()].sort((a,b)=>a.unitid-b.unitid)) {
    const counts = {history_syllabus:0,course_file:0,history_readings:0};
    for (const item of campus.links.values()) {
      if (!numbers.has(item)) {
        pointers.push(item.line);
        numbers.set(item,pointers.length);
      }
      counts[item.kind]++;
      links.push({...item, unitid:campus.unitid, pointer_line:numbers.get(item)});
    }
    const status = !campus.domains.size ? 'outside_edu' : !campus.captured ? 'no_domain_rows' :
      campus.links.size ? 'url_candidates' : 'no_url_candidate';
    totals.push({unitid:campus.unitid,domains:[...campus.domains].sort().join('|') || '-',
      captured:campus.captured,...counts,total:campus.links.size,status,
      frame:campus.reported ? 'reported' : 'no_row'});
  }
  mkdirSync(dir,{recursive:true});
  output(out('counts.tsv'), 'unitid domains captured history_syllabus course_file history_readings total status frame', totals);
  output(out('candidates.tsv'), 'unitid kind url capture shared_units range_no record_no pointer_line', links);
  output(out('ranges.tsv'), 'range_no url range http content_range sha256 started finished blocks records edu', receipts);
  writeFileSync(out('pointers.cdxj'), pointers.map(s=>s+'\n').join(''));
  console.log(totals.length, 'institutions,', pointers.length, 'URLs,',links.length,'unit-URL pairs');
  for (const frame of ['reported','no_row']) {
    const rows = totals.filter(r=>r.frame===frame);
    console.log(frame, Object.fromEntries(['outside_edu','no_domain_rows','url_candidates','no_url_candidate']
      .map(status=>[status,rows.filter(r=>r.status===status).length])));
  }
}

export function scan(cache, out, files) {
  const {campuses, match} = directory(files.flatMap(table));
  const {receipt,bytes} = readRange(cache,index);
  const receipts = [{...receipt,range_no:0,blocks:0,records:0,edu:0}];
  for (const [i,r] of plan(bytes).entries()) {
    const {receipt} = readRange(cache,r);
    const part = summary(cache,r,receipt);
    receipts.push({...receipt, range_no:i+1, blocks:r.blocks, records:part.records,edu:part.edu});
    for (const [key,n] of part.hosts) {
      const host = key.split(':')[0].split(',').reverse().join('.');
      for (const campus of match(host)) campus.captured += n;
    }
    for (const [record_no,line] of part.rows) {
      const {url} = JSON.parse(line.slice(line.indexOf(' {') + 1));
      const kind = kindOf(url);
      if (!kind) continue;
      const owners = match(new URL(url).hostname);
      if (!owners.size) continue;
      const p = pointer(line);
      assert.ok(p.filename.startsWith('crawl-data/' + crawl + '/'));
      const item = {kind,url,capture:p.timestamp,shared_units:owners.size,range_no:i+1,record_no,line};
      for (const campus of owners) {
        const prev = campus.links.get(url);
        if (!prev || prev.capture < p.timestamp) campus.links.set(url,item);
      }
    }
  }
  report(out,campuses,[],receipts);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  scan(process.argv[2],process.argv[3],[2024,2025].map(y=>new URL('../frame/institutions'+y+'.tsv',import.meta.url)));
