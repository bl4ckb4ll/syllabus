// These checks apply to the History hours in the two cited catalogs. They
// do not certify student records, prerequisites outside History or scheduling.
import assert from 'node:assert/strict';
import {rows} from './intake.mjs';

const byNumber = (a,b) => Number(a.order)-Number(b.order);
const hours = slots => slots.reduce((total,r)=>total+Number(r.credits),0);
const names = {uam:'University of Arkansas at Monticello',utc:'University of Tennessee at Chattanooga'};

function monticello(slots) {
  assert.equal(slots.length,11);
  assert.deepEqual(slots.slice(0,5).map(s=>s.course.split('-')[1]),['1013','1023','2213','2223','3513']);
  assert.ok(slots.every(s=>s.gap==='-'));
  const electives = slots.slice(5);
  assert.ok(electives.every(s=>['3000','4000'].includes(s.level)));
  for (const area of ['American','Non-American']) {
    assert.equal(hours(electives.filter(r=>r.area===area)),9,area+' elective credit');
  }
}

function chattanooga(slots) {
  assert.equal(slots.length,13);
  assert.ok(slots.slice(0,2).every(s=>/^utc-(1110|1120|2010|2020)$/.test(s.course)));
  assert.equal(slots[2].course,'utc-2100');
  const breadth = slots.slice(3,9);
  const surveys = breadth.filter(r=>r.level==='2000');
  assert.equal(surveys.length,2);
  assert.ok(surveys.every(r=>!['utc-2010','utc-2020'].includes(r.course)));
  assert.notEqual(surveys[0].area,surveys[1].area);
  assert.equal(breadth.filter(r=>r.level==='3000').length,4);
  for (const area of ['US','Europe','World']) {
    const regional = breadth.filter(r=>r.area===area);
    assert.equal(regional.length,2,area+' breadth');
    assert.ok(regional.some(s=>s.level==='3000'),area+' advanced breadth');
  }
  assert.equal(slots[9].course,'utc-4020');
  assert.equal(slots[10].course,'utc-4500');
  assert.equal(hours(slots.slice(11)),6);
}

export function validateSlots(slug,slots) {
  assert.ok(Object.hasOwn(names,slug));
  assert.equal(new Set(slots.map(s=>s.course)).size,slots.length);
  for(const [i,s] of slots.entries()) {
    assert.equal(Number(s.order),i+1);
    assert.equal(s.credits,'3');
    assert.ok(s.requirement_slot && s.gap && s.course.startsWith(slug+'-'));
    const number = s.course.split('-')[1];
    if (s.gap==='-') assert.equal(s.level,number[0]+'000');
    else assert.ok(s.course.endsWith('-gap'));
  }
  if(slug==='uam') monticello(slots);
  else chattanooga(slots);
}

// Assign reviewed sections to explicit slots, leaving named holes visible.
// Unused surveys stay accessible under the school's alternatives.
export function arrangeExample(input, program, sections, paths, gaps) {
  const slug = program.id.split('-history-')[0];
  if (!Object.hasOwn(names,slug)) return;
  assert.equal(program.school,names[slug]);
  const slots = rows(input+'slots.tsv');
  validateSlots(slug,slots);
  const utc = slug==='utc';
  const separate = [...sections.values()].filter(c=>c.path===program.id && !slots.some(s=>s.course===c.course));
  if (separate.length) {
    const alternative = {...program,id:slug+'-history-alternatives',expected_courses:separate.length,
      title:'Other introductory surveys',cohort:'Alternative sections',
      scope:'The two US surveys can replace either or both introductory choices. They cannot fill regional breadth slots.'};
    paths.push(alternative);
    separate.forEach((c,i)=>Object.assign(c,{path:alternative.id,order:i+1}));
  }
  Object.assign(program,{id:utc?'utc-history-2016':'uam-history-2023',
    kind:'historical_selection',expected_courses:slots.length,expected_credits:hours(slots),
    cohort:utc?'2016 curriculum':'2023–24 program review',
    title:utc?'History BA · 10 of 13 course lists':'History BA · 11 of 11 course lists'});
  for (const slot of slots) {
    const {course,credits,order,requirement_slot,gap}=slot;
    if (gap!=='-') {
      assert.ok(!sections.has(course));
      const source=program.catalog.split('#')[0]+'#page='+(slot.area==='World'?163:164);
      sections.set(course,{course,code:'Open slot',title:requirement_slot,term:'No section selected',
        placement:'Credit target from the program requirements.',source});
      gaps.push({path:program.id,course,description:gap});
    }
    const section=sections.get(course);
    assert.ok(section,course);
    if(gap==='-') assert.ok(section.code.includes(course.split('-')[1]),course);
    Object.assign(section,{path:program.id,order,credits,requirement_slot});
  }
}

export function orderedSections(programs, sections) {
  const order = new Map([...programs.values()].map((p,i)=>[p.id,i]));
  const rank = r => order.get(r.path) ?? order.size;
  return [...sections.values()].sort((a,b)=>rank(a)-rank(b)||byNumber(a,b));
}
