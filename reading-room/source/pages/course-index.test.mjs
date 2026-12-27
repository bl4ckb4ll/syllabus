import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const read = file => readFileSync(new URL('../../web/'+file,import.meta.url),'utf8');
const additionalCourses = runInNewContext(read('course-index.js')+'\nadditionalCourses');
const tables = new Map();
function rows(name) {
  if (!tables.has(name)) {
    const [header,...lines] = read('data/'+name+'.tsv').replace(/\n+$/,'').split('\n');
    const keys = header.split('\t');
    tables.set(name,lines.map(line=>Object.fromEntries(line.split('\t').map((v,i)=>[keys[i],v]))));
  }
  return tables.get(name);
}
const courses = Array.from(additionalCourses(rows));
const course = id => courses.find(c=>c.id===id);
const passages = courses.flatMap(c=>c.assignments);
const passage = id => passages.find(a=>a.id==='prompt-'+id);

test('course links are unique and use only school and term evidence from public records',()=>{
  assert.equal(new Set(courses.map(c=>c.id)).size,courses.length);
  for (const c of courses) {
    assert.match(c.id,/^[a-zA-Z0-9_-]+$/);
    assert.ok(c.title && c.school,c.id);
    assert.match(c.source,/^https:\/\//);
    for (const r of c.readings) {
      assert.match(r.source,/^https:\/\//);
      assert.ok(r.title && r.status,c.id);
    }
  }
  assert.equal(course('guide-bls-321').instructor,'');
  assert.equal(course('guide-westmont'),undefined);  // Unadopted proposal
  assert.equal(course('guide-washington'),undefined); // Catalog only on recheck
  assert.equal(course('philosophy-1a96eb3452c4515bacce'),undefined); // Host differs from offering
  assert.equal(course('philosophy-c8c83a49f6c7e4a8b0be').term,'');
  assert.equal(course('philosophy-fbb58b28181f9ead4b95').readings.length,0);
  assert.equal(courses.filter(c=>c.collection==='Liberal arts').length,590);
  assert.equal(courses.filter(c=>c.collection==='Philosophy').length,309);
});

test('pair further readings with their own section and preserve same-URL instructor differences',()=>{
  assert.equal(courses.filter(c=>c.collection==='History').flatMap(c=>c.readings).length,5880);
  const after = course('history-g100fa20');
  assert.equal(after.historyPath,'grinnell-history-2020-2023');
  assert.equal(after.readings.length,18);
  assert.equal(after.readings.filter(r=>r.status==='Further reading').length,8);
  assert.equal(course('history-grinnell-100'),undefined);
  const first = course('history-cortland-201-dekoter-f11');
  const second = course('history-cortland-201-etherington-f11');
  assert.equal(first.source,second.source);
  assert.notEqual(first.instructor,second.instructor);
  assert.ok(course('history-yale-hist-s2252-su26').readings.every(r=>r.status.includes('Cancelled')));
});

test('readings keep linked schedules, portions, and document-specific evidence',()=>{
  const crito = course('philosophy-aa5c3854d704ef544519').readings.find(r=>r.title==='Crito');
  assert.match(crito.when,/Benjamin Jowett/);
  assert.equal(crito.status,'required');
  assert.match(crito.source,/fall-2025\/pages\/readings\/$/);
  const ukrainian = course('arts-reg-umass-forlangc111uk-f26');
  assert.match(ukrainian.readings[0].source,/^https:\/\/docs.google.com\/document\//);
  assert.notEqual(ukrainian.readings[0].source,ukrainian.source);
  const course2026 = course('arts-reed-fall-2026');
  assert.ok(course2026.readings.some(r=>r.title.includes('Gilgamesh')));
  assert.ok(course2026.assignments.some(a=>a.id==='prompt-reed-uruk'));
  assert.equal(course('arts-reed-fall-2025').assignments.length,0);
  assert.equal(courses.filter(c=>c.source===course2026.source).length,1);
});

test('the exact shelf offering connects both Homer assignments to its ten scheduled works',()=>{
  const homer = course('prompt-mit21l001');
  assert.equal(homer.instructor,'Arthur Bahr');
  assert.equal(homer.term,'Fall 2008');
  assert.match(homer.source,/pages\/syllabus\/$/);
  assert.equal(homer.readings.length,10);
  assert.ok(!homer.readings.some(r=>r.title.includes('Metamorphoses')));
  const first = passage('agamemnon').questions[0].refs[0];
  assert.equal(first.title,'The Iliad');
  assert.match(first.when,/Meetings 2–5/);
  assert.equal(passage('homer-virgil').questions[0].refs[0].title,'The Aeneid');
  let linked = 0;
  for (const c of courses) for (const a of c.assignments) {
    const q = a.questions[0];
    if (!q.refs) continue;
    assert.equal(q.basis,'related');
    assert.ok(c.readings.includes(q.refs[0]));
    linked++;
  }
  assert.equal(linked,38);
});

test('every published passage keeps its attribution, date and distinction from editorial material',()=>{
  assert.equal(passages.length,215);
  assert.equal(new Set(passages.map(a=>a.id)).size,215);
  assert.equal(courses.filter(c=>c.assignments.length).length,59);
  for (const p of rows('prompts')) {
    const a = passage(p.id);
    assert.equal(a.source,p.source);
    assert.equal(a.locator,p.locator);
    assert.equal(a.questions[0].excerpt,p.wording);
    assert.equal(a.questions[0].text,p.subject);
    if (p.extent==='description') assert.match(a.label,/Description only/);
    if (p.kind==='Study guide') assert.match(a.label,/Exam preparation/);
    if (p.extent==='criterion') assert.match(a.label,/Grading criterion/);
  }
  for (const d of rows('prompt-schedule')) {
    const a = passage(d.prompt);
    assert.equal(a.when,d.due);
    assert.equal(a.deadlineSource,d.deadline_source);
    assert.equal(a.scheduleSource,d.schedule_source);
  }
  assert.equal(passages.filter(a=>a.instructions.includes('Access was denied')).length,7);
  assert.equal(passage('lamar-song').extent,'objective');
  assert.equal(course('guide-bls-321').assignments.length,0);
  assert.ok(course('guide-american').assignments.includes(passage('american-exam-2023')));
  assert.ok(course('prompt-american-hist251-s26').assignments.includes(passage('american-exam-2026')));
});

test('reject substitutions across terms, schedule owners and source documents',()=>{
  function reject(table,selected,changes,reason) {
    const edited = rows(table).map(r=>selected(r) ? {...r,...changes} : r);
    assert.throws(()=>additionalCourses(name=>name===table ? edited : rows(name)),reason);
  }
  reject('prompt-courses',r=>r.id==='reed',{term:'Fall 2025'},/Mismatched offering/);
  reject('philosophy-linked',r=>r.document==='aa5c3854d704ef544519',
    {document:'4677fc2603a013d35ef3'},/Mismatched reading schedule/);
  reject('prompts',r=>r.id==='american-exam-2023',
    {source:passage('american-exam-2026').source},/Mismatched handout/);
  reject('prompts',r=>r.id==='co-euthyphro-quiz',
    {work:'ph-37b02568ad7fba6c126e'},/Mismatched course reading/); // Another term, same book
  reject('courses',r=>r.id==='mit21l001',{term:'Fall 2020'},/Mismatched offering/);
});

const {seminarIndex,addCourseLists} = runInNewContext(
  read('course-index.js')+'\n'+read('seminars.js')+'\n({seminarIndex,addCourseLists})');

test('every featured class has one original warm-up and all of its own writing choices',()=>{
  const {courses,questions,starters} = seminarIndex(rows);
  const featured = [...courses.values()];
  const assignments = featured.flatMap(c=>c.assignments);
  assert.equal(new Set(featured.map(c=>c.school)).size,25);
  assert.equal(courses.size,65);
  assert.equal(assignments.length,228);
  assert.equal(questions.size,373);
  assert.equal(featured.flatMap(c=>c.readings).length,582);
  assert.equal(new Set(starters.map(s=>s.course)).size,courses.size);
  for (const s of starters) {
    assert.ok(s.headline && s.start && s.focus && s.subject);
    assert.equal(s.question.id,s.id);
    assert.ok(s.course.assignments.includes(s.assignment));
    assert.ok(s.assignment.questions.includes(s.question));
  }
  for (const a of assignments) assert.ok(a.questions.length,a.id);
  for (const {course,question} of questions.values()) {
    for (const r of question.refs) assert.ok(course.readings.includes(r));
    assert.equal(new URL(question.source).protocol,'https:');
  }
  const essay = questions.get('smith-borders-2023-novel-3').assignment;
  assert.equal(essay.questions.length,9);
  assert.match(essay.instructions,/Choose one/);
  assert.match(essay.length,/writer’s memo/);
  const bagel = questions.get(starters[0].id);
  assert.equal(bagel.question.id,'oberlin-metaphysics-2009-second-2');
  assert.match(bagel.assignment.instructions,/unit exam instead/);
  assert.equal(bagel.question.excerpt,'Do you think that holes exist?');
});

test('one calendar per Reed term, one copy of each paper and both original sources',()=>{
  const {courses,questions,pairs} = addCourseLists(seminarIndex(rows),rows);
  assert.equal(courses.size,2522);
  const earlier = questions.get('reed-hum-2025-one-1');
  const later = questions.get('reed-hum-2026-one-1');
  assert.equal(earlier.question.refs[0].title,later.question.refs[0].title);
  assert.notEqual(earlier.question.refs[0].source,later.question.refs[0].source);
  assert.equal(later,questions.get('prompt-reed-uruk'));
  assert.notEqual(earlier.question.text,later.question.text);
  for (const {course} of [earlier,later]) {
    assert.ok(course.calendar.length > course.readings.length);
    assert.equal([...courses.values()].filter(c=>c.source===course.source).length,1);
  }
  for (const pair of pairs) {
    assert.ok(questions.has(pair.left),pair.left);
    assert.ok(questions.has(pair.right),pair.right);
    assert.notEqual(questions.get(pair.left),questions.get(pair.right));
  }
});

test('reject cross-term links, missing warm-ups and repeated offerings',()=>{
  const changed = rows('essay-questions').map(q=>q.id==='reed-hum-2025-one-1'
    ? {...q,reading_links:'reed-hum-2026-gilgamesh'} : q);
  assert.throws(()=>seminarIndex(name=>name==='essay-questions'?changed:rows(name)),/Wrong course/);
  const starters = rows('first-questions');
  assert.throws(()=>seminarIndex(name=>name==='first-questions'?starters.slice(1):rows(name)),/starting question/);
  assert.throws(()=>seminarIndex(name=>name==='first-questions'?[...starters,starters[0]]:rows(name)),/repeated class/);
});
