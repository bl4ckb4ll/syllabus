import assert from 'node:assert/strict';
import {intake as source, rows as table, evidence, data} from './intake.mjs';

const intake = evidence.slice(0,-1);
const fuse = 'usf-history-2026-fuse';
const other = 'usf-history-other';

const read = name => source(name).map((r,i) => ({...r, line:i+2}));
const plan = read('follow-up/usf/fuse-2026-reading-path');
const rechecks = read('follow-up/usf/syllabus-rechecks');
const catalog = plan[0].plan_source_url;
const books = 'usf/book-assignments';
const outside = 'usf/other-departments';
const followup = 'follow-up/usf/added-book-assignments';
const later = 'third-pass/usf/books';
const sections = new Map();
const rows = new Map();

function addSection(r, course, section, source) {
  const season = {'Summer 2026': 'su26', 'Fall 2026': 'fa26', 'Spring 2027': 'sp27'}[r.term];
  assert.ok(season && source && course && section, r.document_id);
  const id = 'usf-' + course.toLowerCase().replace(' ', '-') + '-' + section.toLowerCase() + '-' + season;
  const item = {course: id, code: course + '.' + section, title: r.course_title,
    term: r.term, instructor: r.instructor, source};
  if (sections.has(r.document_id)) assert.deepEqual(sections.get(r.document_id), item);
  else {
    sections.set(r.document_id, item);
    rows.set(r.document_id, []);
  }
}

for (const r of read('usf/sections')) {
  if (r.scope_or_status.startsWith('read;')) addSection(r, r.course, r.section, r.syllabus_html);
}
for (const r of read(outside)) {
  addSection(r, r.course, r.department_section.split(' ').at(-1), r.source_url);
}
for (const r of read('third-pass/usf/sections')) {
  const [code, number, , section] = r.section.split(' ');
  addSection(r, code + ' ' + number, section, r.source_url);
}
assert.equal(sections.size, 111);

// Matching a title alone can conflate different authors or volumes. These
// specific works have been checked against works.tsv. Editions remain separate.
const works = new Map(table(data + 'works.tsv').map(r => [r.id, r]));
const links = {
  [books]: {68:'usf-22',69:'usf-07',73:'usf-12',74:'usf-03',75:'usf-04',
    76:'apology',77:'usf-06',92:'arnold'},
  [later]: {5:'douglass',34:'inferno',67:'merriman',140:'presnell-historian'}
};
const normalize = s => s.toLowerCase().replace(/\W/g, '');

// Manual lookup in the registrar's Fall 2026 list, pages 55 and 56.
// The line number is in usf/book-assignments.tsv. Confirm the section before
// associating the product. Print is preferred when both formats are listed.
const products = {
  16:['AMH 2010.601','9780593467107','print'],
  36:['AMH 2020.602','9780451527530','2000 print with Jackson afterword'],
  37:['AMH 2020.602','9781595585509','2016 print'],
  86:['EUH 3575.001','9798765171523','second edition e-book'],
  87:['EUH 3575.001','9781789142914','print'],
  92:['HIS 3002.601','9780192853523','2000 print'],
  93:['HIS 3002.601','9780300198935','2015 print'],
  94:['HIS 3002.601','9780197762189','2024 print'],
  130:['HIS 3930.601','9780691152363','2011 print'],
  184:['HIS 4936.691','9780544947108','2016 print'],
  185:['HIS 4936.691','9780822358589','2015 print'],
  186:['HIS 4936.691','9780300101935','2002 print'],
  187:['HIS 4936.691','9780801434150','2015 print'],
  188:['HIS 4936.691','9781512828146','2025 print']
};

function validISBN(s) {
  if (/^97[89]\d{10}$/.test(s))
    return [...s].reduce((sum,x,i) => sum + Number(x) * (i % 2 ? 3 : 1), 0) % 10 === 0;
  if (/^\d{9}[\dX]$/.test(s))
    return [...s].reduce((sum,x,i) => sum + (x === 'X' ? 10 : Number(x)) * (10 - i), 0) % 11 === 0;
  return false;
}

// Retain unsplit notes when a description combines alternatives or conflicting
// information. Never infer whole-book reading from a required materials entry.
function describe(file, r, code, locator) {
  let portion = r.extent ?? r.scope;
  let edition = '', isbn = '';
  const raw = portion.match(/\bISBN ([0-9X]+)/)?.[1];
  if (raw && validISBN(raw)) {
    isbn = raw;
    portion = portion.replace(/(?:; )?ISBN [0-9X]+(?:; )?/, (m) =>
      m.startsWith('; ') && m.endsWith('; ') ? '; ' : '');
  } else if (raw && portion === 'ISBN ' + raw) {
    edition = 'Syllabus ISBN ' + raw + ' (invalid check digit)';
    portion = '';
  }
  if (file === books && [92,93,94].includes(r.line)) [portion,edition] = portion.split(', ');
  else if (file === books && [16,130].includes(r.line)) [portion,edition] = portion.split('; ');
  else if (/^(?:\d{4}$|\d+(?:st|nd|rd|th) ed\.|.* translation(?:, \d{4})?$|[A-Za-z. -]+ \d{4}$)/.test(portion)) {
    const [first,...notes] = portion.split('; ');
    edition = first;
    portion = notes.join('; ');
  } else if (/^(?:2003|2021); /.test(portion)) {
    edition = portion.slice(0,4);
    portion = portion.slice(6);
  }
  if (file === books && products[r.line]) {
    const [expected,number,format] = products[r.line];
    assert.equal(expected, code);
    isbn = number;
    const page = code === 'HIS 4936.691' ? 56 : 55;
    locator += '. ISBN from USF’s Fall 2026 textbook list, p. ' + page + '.';
    edition = (edition ? edition + ' (syllabus) · ' : '') + format + ' (USF registrar)';
  }
  if (isbn) assert.ok(validISBN(isbn));
  return {edition, isbn, portion, locator};
}

for (const [file,tag] of [[books,'usf'],[outside,'usf-external'],[followup,'usf-followup'],[later,'usf-later']]) {
  for (const r of read(file)) {
    const section = sections.get(r.document_id);
    assert.ok(section, r.document_id);
    assert.equal(section.source, r.source_url);
    assert.equal(section.code, r.course + '.' + (r.section ?? r.department_section.split(' ').at(-1)));
    const title = r.book_or_work_title ?? r.title;
    const author = r.author_as_supported ?? r.author;
    const work_id = links[file]?.[r.line] || '';
    if (work_id) assert.equal(normalize(works.get(work_id).title), normalize(title));
    const status = file === outside ? 'required list' :
      (r.assignment_role ?? r.reading_role) + ' · ' + (r.kind ?? r.material);
    const locator = r.source_locator ?? r.locator ??
      'Required Texts and/or Readings and Course Materials, entry ' + r.required_texts_entry;
    rows.get(r.document_id).push({
      id: section.course + '-' + tag + '-l' + String(r.line).padStart(3,'0'),
      course: section.course, author, title, status, source: r.source_url,
      ...describe(file,r,section.code,locator), work_id,
      provenance: intake + '/' + file + '.tsv#L' + r.line
    });
  }
}

export function addUSF(paths, allCourses, allReadings, allGaps, allCopies) {
  function collection(info) {
    const courses = [], readings = [], gaps = [], copies = [];
    const path = info.id;
    function gap(description, course = '') { gaps.push({path, course, description}); }
    function add(key, requirement_slot, placement, credits) {
      const section = sections.get(key);
      courses.push({path, order:courses.length + 1, requirement_slot, credits, placement, ...section});
      const assigned = rows.get(key);
      if (path === fuse) {
        // Keep the syllabus entries in numerical order within each component.
        const order = r => (r.status.startsWith('required') ? 0 : 1000) +
          Number(r.locator.match(/entry (\d+)/)[1]);
        assigned.sort((a,b) => order(a) - order(b));
      }
      readings.push(...assigned.map(r => ({path,...r})));
    }
    function copy(file, line, label, url, detail) {
      const r = readings.find(row => row.provenance === intake + '/' + file + '.tsv#L' + line);
      assert.ok(r);
      copies.push({reading:r.id, label, url, detail});
    }
    function save(expected) {
      assert.equal(courses.length, info.expected_courses);
      assert.equal(courses.reduce((sum,c) => sum + Number(c.credits), 0), info.expected_credits);
      assert.equal(readings.length, expected);
      assert.equal(new Set(courses.map(c => c.course)).size, courses.length);
      assert.equal(new Set(readings.map(r => r.id)).size, expected);
      paths.push(info);
      allCourses.push(...courses);
      allReadings.push(...readings);
      allGaps.push(...gaps);
      allCopies.push(...copies);
    }
    return {gap, add, copy, save, courses};
  }

  const a = collection({
    id:fuse, school:'University of South Florida', title:'History BA — 2026–27 Fuse transfer plan',
    cohort:'2026–27 transfer plan with Fall 2026 examples', kind:'transfer_plan_illustrative_selection',
    expected_courses:12, expected_credits:36, catalog,
    scope:'The major takes 30 credits after transfer. Nine of its ten slots have syllabus examples covering 27 credits. The two admission courses add six credits earned during the A.A. All 11 examples come from USF in Fall 2026. The plan places them across several terms. Only Historical Methods and the Pro-Seminar are required by name.'
  });
  a.gap('The Year 3 fall elective remains open. The Fuse plan prints 1000 level, and no matching history section has been verified.');
  a.gap('The two U.S. surveys illustrate the admission requirement. Readings at the student’s A.A. college may differ. USF also recommends two HIS electives before transfer.');
  a.gap('The path covers named works in selected syllabi. Other readings on Canvas, articles and sources students choose for research remain outside this list.');
  a.gap('Where listed, ISBNs identify one product in the Fall 2026 USF textbook list, pp. 55–56. Assigned portions and reading status come from the syllabus.');
  const selected = new Set();
  for (const c of plan) {
    const key = c.public_example_document;
    const pre = c.slot.startsWith('prerequisite');
    const requirement = pre ? 'Admission ' + c.slot.at(-1) + ' of 2' : c.requirement;
    const slot = c.planned_term + ' · ' + requirement;
    if (!key) {
      assert.equal(c.slot,'major 4');
      const course = 'usf-fuse-1000-open';
      a.courses.push({path:fuse, order:a.courses.length + 1, course, requirement_slot:slot, credits:c.credits,
        placement:'USF lists the slot on page 1 of its transfer plan. Section and readings unverified.',
        code:'Open slot', title:'1000-level history elective', term:'2026–27 plan', instructor:'', source:catalog + '#page=1'});
      a.gap('USF’s 2026–27 Course Inventory search returned no 1000-level courses under AFH, AMH, ASH, EUH, HIS, LAH or WOH. Whether another course level can count here needs confirmation.', course);
      continue;
    }
    const s = sections.get(key);
    assert.equal(s.source,c.source_url);
    assert.equal(s.title,c.course_title);
    assert.equal(s.code,c.course + '.' + c.section);
    assert.equal(s.term,c.example_term);
    assert.equal(rows.get(key).length,Number(c.recorded_work_pairs));
    selected.add(key);
    let placement = 'One possible upper-level elective. Future offerings may differ.';
    if (pre) placement = 'A.A. prerequisite, outside the 30 major credits. This USF section illustrates a possible subject.';
    if (c.course === 'HIS 3002') placement = 'Required methods course. The plan places this before HIS 4936.';
    if (c.course === 'HIS 4936') placement = 'Required Pro-Seminar after methods. Students choose a section and research topic.';
    a.add(key, slot, placement, c.credits);
    if (c.course === 'AMH 3421') a.gap('The registrar lists no required textbook. The syllabus names two books without giving page ranges.',s.course);
    if (c.course === 'HIS 3308') a.gap('The registrar lists no required textbook. The course schedule identifies portions of 22 books. Some additional chapters are optional.',s.course);
    if (c.course === 'HIS 4936') a.gap('The syllabus lists five required books. Portions and student-selected research materials remain open.',s.course);
    if (c.course === 'HIS 3930') a.gap('The syllabus assigns the whole book and gives 2010. The registrar lists a choice of formats, including a 2011 print copy.',s.course);
  }
  assert.equal(selected.size,11);
  function duBois(target,line) {
    target.copy(books,line,'Read The Souls of Black Folk at Project Gutenberg',
      'https://www.gutenberg.org/cache/epub/408/pg408-images.html',
      'The contents link to the assigned chapters, including II, III, VII–IX and XIV. The syllabus names no edition.');
  }
  duBois(a,33);
  a.copy(books,47,'Read Venture Smith’s narrative at Project Gutenberg',
    'https://www.gutenberg.org/cache/epub/10075/pg10075-images.html',
    'The transcription gives New London, 1798, and includes three chapters and the certificate.');
  a.copy(books,52,'Read the 1864 proceedings at the Library of Congress (PDF)',
    'https://tile.loc.gov/storage-services/public/gdcmassbookdig/grandcelebration00newo/grandcelebration00newo.pdf#page=3',
    'The scan opens at the title page. The schedule assigns selections without naming the pages.');
  a.save(65);

  const b = collection({
    id:other, school:'University of South Florida', title:'Other USF history sections',
    cohort:'Summer 2026 through Spring 2027', kind:'collection', expected_courses:100, expected_credits:0,
    catalog:'https://usf.simplesyllabus.com/en-US/',
    scope:'Compare 100 other sections across three terms. Instructors teaching the same course can assign different books. The 305 named readings include excerpts, options and tentative selections. Eight sections still lack an identified book. Spring 2027 syllabi describe planned reading.'
  });
  b.gap('This collection omits the 11 section examples already listed in the Fuse path. Each section stands on its own. No degree credit total applies.');
  b.gap('Fall 2026 includes five sections taught outside the History department. Summer 2026 and Spring 2027 include upper-level history and selected ancient and medieval courses. Coverage of lower-level surveys varies.');
  const sorted = [...sections.entries()].filter(([key]) => !selected.has(key));
  const terms = ['Summer 2026','Fall 2026','Spring 2027'];
  sorted.sort(([,a],[,b]) => a.code.localeCompare(b.code,'en') || terms.indexOf(a.term) - terms.indexOf(b.term));
  for (const [key,s] of sorted) {
    const slot = s.term === 'Spring 2027' ? 'Planned section' : 'Section example';
    const same = [...sections.values()].filter(t => t.code.split('.')[0] === s.code.split('.')[0]);
    const placement = same.length > 1 ? 'One of several sections of this course. Reading lists vary by instructor and term.' :
      'Readings apply to this section and term.';
    b.add(key,slot,placement,'');
    const check = rechecks.find(r => r.document_id === key);
    if (check) b.gap(check.finding,s.course);
    else if (!rows.get(key).length) b.gap('The public syllabus review did not identify a book for this section.',s.course);
    if (s.code === 'AMH 2010.501') b.gap('The syllabus names volume 2. The registrar lists a volume 1 product for the same section.',s.course);
    if (s.code === 'AMH 3201.601' && s.term === 'Spring 2027')
      b.gap('The syllabus gives 0226691428 for Crusade for Justice. The number fails the ISBN check digit, so the search uses title and author.',s.course);
  }
  duBois(b,28);
  b.save(305);
}
