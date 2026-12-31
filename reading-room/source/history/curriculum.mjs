// Unit IDs attach reviewed evidence. A hostname, title or matched number alone cannot.
import assert from 'node:assert/strict';
import {root, data, rows, table} from './intake.mjs';
import {expansion} from './national.mjs';

const states = new Set(('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA '+
  'MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY').split(' '));
export const nationalFrame = row => states.has(row.state) && ['first','second_only'].includes(row.report);

// This metric is purposely narrower than the Reading Room inventory.
// New status labels need an explicit judgment in the reviewed vocabulary.
export function assigned(book, section, labels, portions=new Map()) {
  const label = labels.get(book.status);
  assert.ok(label, 'Review the new reading label: '+book.status);
  // A placement note can mention cancellation of a *different* offering.
  // The reviewed status vocabulary excludes the cancelled Yale proposal.
  const future = /\b20(?:2[7-9]|[3-9]\d)\b/.test(section.term);
  return !future && (label==='assigned' || portions.has(book.id));
}

function unique(values, key) {
  const byId = new Map(values.map(row=>[row[key], row]));
  assert.equal(byId.size,values.length,'Duplicate '+key);
  return byId;
}

export function checkOutline(row, campus) {
  assert.ok(campus && campus.institution===row.institution, row.unitid);
  assert.ok(['rule','plan'].includes(row.scope));
  assert.match(row.program,/history|historical studies/i);
  assert.doesNotMatch(row.program,/\b(minor|general education|certificate)\b/i);
  assert.ok(row.required.trim() && row.locator.trim(),row.unitid);
  assert.equal(new URL(row.url).protocol,'https:');
  assert.ok(['direct','indexed','retained'].includes(row.evidence));
  if (row.evidence==='direct') assert.match(row.sha256,/^[a-f0-9]{64}$/,row.unitid);
  else assert.equal(row.sha256,'');
}

export function checkMatch(row, unitid, outline, section) {
  assert.equal(row.unitid,unitid,row.course);
  assert.equal(row.code,section.code,row.course);
  assert.ok(row.basis && ['required','choice','other_track','dual','general'].includes(row.role));
  assert.ok(['section','catalog'].includes(row.source));
  if (row.source==='catalog') assert.equal(outline?.scope,'rule',row.course);
  if (['required','choice','other_track'].includes(row.role)) assert.equal(row.source,'catalog');
  if (row.role==='dual') assert.equal(row.source,'section');
}

export function curriculum(directory, paths, courses, books) {
  const input = name=>rows(expansion+'requirements/'+name+'.tsv');
  const units=unique(directory,'unitid');
  const majors=unique(input('majors'),'unitid');
  const matches=unique([...input('matches'), ...rows(expansion+'batch/matches.tsv')],'course');
  const sections=unique(courses,'course');
  const portions=unique(input('portions'),'id');
  const readings=unique(books,'id');
  for (const [id,r] of portions) assert.ok(readings.get(id)?.portion && r.basis,id);
  const pathSchool=unique(paths,'id');
  const bySchool=new Map(directory.filter(r=>r.path).map(r=>[pathSchool.get(r.path).school,r.unitid]));
  const labels=new Map([...unique(input('labels'),'status')].map(([status,r])=>[status,r.classification]));
  for (const label of labels.values()) assert.ok(['assigned','other'].includes(label));
  for (const [id,row] of majors) checkOutline(row,units.get(id));
  const unitFor = section=>bySchool.get(pathSchool.get(section.path).school);
  const evidence=new Map();
  const counts=new Map();
  for (const book of books) {
    const section=sections.get(book.course);
    assert.equal(book.path,section.path);
    const id=unitFor(section);
    assert.ok(id);
    if (!evidence.has(id)) evidence.set(id,{sections:new Set(),assigned:0,matched:0});
    const tally=evidence.get(id);
    tally.sections.add(book.course);
    if (!counts.has(book.course)) counts.set(book.course,{readings:0,assigned:0});
    const count=counts.get(book.course);
    count.readings++;
    if (assigned(book,section,labels,portions)) {
      count.assigned++;
      tally.assigned++;
      if (['required','choice','dual','other_track'].includes(matches.get(book.course)?.role)) tally.matched++;
    }
  }
  const links=[];
  for (const [key,row] of matches) {
    const section=sections.get(key);
    assert.ok(section && evidence.get(row.unitid)?.sections.has(key),key);
    checkMatch(row,unitFor(section),majors.get(row.unitid),section);
    links.push({...row,term:section.term,path:section.path,...counts.get(key),
      url:row.source==='section'?section.source:majors.get(row.unitid).url});
  }
  const index=directory.filter(r=>r.report!=='no_row'||r.path||majors.has(r.unitid)).map(r=>{
    const rule=majors.get(r.unitid), tally=evidence.get(r.unitid);
    assert.equal(!!tally,+r.readings>0);
    return {unitid:r.unitid,institution:r.institution,state:r.state,report:r.report,
      frame:nationalFrame(r)?'positive_us':r.report==='zero'?'zero':r.report==='no_row'?'outside':'territory',
      major:rule?.scope==='rule'?rule.evidence:rule?'plan':'missing',catalog_year:rule?.catalog_year||'',
      path:r.path,sections:tally?.sections.size||0,readings:r.readings,
      assigned:tally?.assigned||0,assigned_in_matched_courses:tally?.matched||0};
  });
  const project=(name,values)=>({file:new URL(data+'history-'+name+'.tsv',root),content:table(Object.keys(values[0]),values)});
  return [project('index',index),project('majors',[...majors.values()]),project('matches',links)];
}
