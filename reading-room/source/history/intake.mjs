// Rebuild the shelf from reviewed evidence. A book's source line identifies an
// occurrence in a section, even when titles repeat or editors differ.
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

export const root = new URL('../../../', import.meta.url);
export const evidence = 'planning/2026-11-28-history-majors/';
export const data = 'reading-room/web/data/';

export function rows(file) {
  const [header, ...lines] = readFileSync(new URL(file, root), 'utf8').replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/);
  const fields = header.split('\t');
  return lines.filter(Boolean).map((line, i) => {
    const values = line.split('\t');
    while (values.length < fields.length) values.push('');
    assert.equal(values.length, fields.length, file + ':' + (i + 2));
    return Object.fromEntries(fields.map((key, j) => [key, values[j]]));
  });
}

export function intake(file) {
  return rows(evidence + file + '.tsv').map((record, i) => {
    // The FSU export uses CSV-style quoting within tab-delimited fields.
    if (file.startsWith('fsu/')) {
      for (const [key, value] of Object.entries(record)) {
        if (/^".*"$/.test(value)) record[key] = value.slice(1, -1).replaceAll('""', '"');
      }
    }
    return {...record, provenance: evidence + file + '.tsv#L' + (i + 2)};
  });
}

export function table(fields, values) {
  return [fields.join('\t'), ...values.map(record => fields.map(field => {
    const value = String(record[field] ?? '');
    assert.ok(!/[\r\n\t]/.test(value), field + ' contains a line or field break');
    return value;
  }).join('\t'))].join('\n') + '\n';
}

export const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function additions(existing, paths, courses, books, gaps) {
  const covered = new Set(existing.map(row => row.provenance));
  function section(path, course, code, title, term, instructor, source, placement, requirement_slot = 'Other section', credits = '') {
    const row = {path, course, code, title, term, instructor, source, placement, requirement_slot, credits,
      order: 1 + courses.filter(c => c.path === path).length};
    courses.push(row);
    return row;
  }
  function book(c, row, title, author, status, portion, locator, source, edition = '', isbn = '') {
    if (covered.has(row.provenance)) return;
    const line = row.provenance.split('#L')[1];
    const id = c.course + '-' + slug(row.provenance.split('/').at(-1).split('.')[0]) + '-' + line;
    const entry = {id, path: c.path, course: c.course, title, author, status, portion, locator, source,
      edition, isbn, provenance: row.provenance};
    books.push(entry);
    covered.add(row.provenance);
    return entry;
  }
  function gap(c, description) {
    gaps.push({path: c.path, course: c.course, description});
  }
  function path(id, school, title, cohort, catalog, scope, kind = 'collection') {
    const list = courses.filter(c => c.path === id);
    paths.push({id, school, title, cohort, catalog, scope, kind, expected_courses: list.length,
      expected_credits: list.reduce((n, c) => n + Number(c.credits), 0)});
  }
  function alternatives(school, id, title, scope) {
    const main = paths.find(p => p.school === school);
    path(id, school, title, 'Other sections', main.catalog, scope);
  }

  function mississippiValley() {
    const school = 'Mississippi Valley State University';
    const primary = 'mvsu-history-2017-2019', other = 'mvsu-history-other';
    const options = intake('mvsu/sections');
    const plan = intake('mvsu/path');
    const records = intake('mvsu/books');
    const extra = intake('follow-up/mvsu/book-evidence-follow-up');
    function syllabus(s, path, slot, credits) {
      const course = section(path, 'mvsu-' + slug(s.id), s.course + ' · ' + s.section, s.course_title,
        s.term, s.instructor, s.syllabus_url, s.role_in_major, slot, credits);
      for (const r of records.filter(r => r.id === s.id)) {
        const clarification = r.book === 'Historian’s Toolbox' ? extra[1] : null;
        const entry = book(course, r, clarification?.title || r.book, clarification?.author || r.author_as_identified,
          r.role, clarification?.portion || r.extent, clarification?.source_locator || r.locator,
          clarification?.source_url || r.syllabus_url, clarification?.edition || r.edition);
        if (clarification) entry.provenance = clarification.provenance;
      }
      if (s.id === '490') {
        for (const r of [extra[0], extra[2]]) book(course, r, r.title, r.author, r.relationship,
          r.portion, r.source_locator, r.source_url, r.edition);
      }
    }
    // The combined Turnipseed text spans both halves of the survey.
    const selection = ['101T','102T','201','202','215','432','490','361','302','401AP','330','387','434'];
    for (const [i, id] of selection.entries()) {
      const s = options.find(s => s.id === id);
      const slot = plan[i];
      if (s) syllabus(s, primary, slot.course, slot.credits);
      else {
        const lead = intake('follow-up/mvsu/advanced-course-leads').find(r => r.course === 'HI ' + id);
        const c = section(primary, 'mvsu-' + slug(id), lead.course + '-' + lead.section, lead.registrar_title,
          lead.term, lead.instructor.replace(/\s+/g, ' '), lead.banner_section, lead.role + ' · registrar only',
          slot.course, slot.credits);
        gap(c, 'CRN ' + lead.crn + ' documents the offering. No reading list recovered.');
      }
    }
    for (const s of options.filter(s => !selection.includes(s.id))) syllabus(s, other, 'Alternate survey', '');
    path(primary, school, 'History major with six example electives', '2017–19 catalog', plan[0].catalog_url + '#page=157',
      'Seven of thirteen slots have book evidence. Five elective candidates and HI 432 have registrar records only. The separate one-credit SS 391 Junior Seminar lies outside the 39 HI credits. Some university PDFs have since gone offline.', 'illustrative_selection');
    alternatives(school, other, 'World history survey alternatives', 'Compare volumes and assignments by instructor and term. Each section substitutes for a survey above.');
  }

  function mississippi() {
    const main = 'olemiss-history-example', other = 'olemiss-history-other';
    const selections = intake('third-pass/mississippi/sample-major');
    const titles = intake('third-pass/mississippi/additional-course-titles');
    const adoptions = intake('third-pass/mississippi/adoptions').concat(intake('third-pass/mississippi/additional-adoptions'));
    const seen = new Set();
    for (const r of [...selections, ...adoptions]) {
      const code = r.fall_2026_code || r.course;
      const key = slug(code + '-' + r.section);
      if (seen.has(key)) continue;
      seen.add(key);
      const matching = adoptions.filter(a => a.course === code && a.section === r.section);
      const title = r.catalog_title || titles.find(t => t.bookstore_course === code)?.catalog_title ||
        selections.find(t => t.fall_2026_code === code)?.catalog_title || 'History · bookstore listing';
      const c = section(r.fall_2026_code ? main : other, 'olemiss-' + key, code + '-' + r.section, title,
        'Fall 2026', matching[0]?.instructor_as_listed, r.bookstore_url || r.source_url,
        r.status || 'Additional bookstore section', r.candidate_role, r.illustrative_credit);
      if (!matching.length) gap(c, 'The store lists no purchase. The seminar’s assigned and student-selected texts remain unknown.');
      for (const a of matching) book(c, a, a.title, a.author_as_listed, a.bookstore_adoption + ' bookstore adoption',
        'No assigned pages or dates supplied', a.locator, a.source_url,
        [a.publisher_labels, a.edition_labels].filter(Boolean).join(' · '), a.identifiers_as_listed);
    }
    path(main, 'University of Mississippi', 'History BA · bookstore example', '2025–26 rules, Fall 2026 sections',
      'https://catalog.olemiss.edu/2026/fall/liberal-arts/history/ba-hist.pdf',
      'Ten sections with named adoptions plus a research seminar. These are books listed for purchase. A changed course numbering system leaves the current distribution and approvals unresolved.', 'adoptions');
  }


  function panel() {
    const reed = 'reed-history-2010-2014', other = 'reed-history-other', chicago = 'chicago-history-sections';
    const panel = 'follow-up/reed-chicago/', newer = 'third-pass/chicago/';
    const lists = ['panel/course-sources', panel + 'reed-courses', panel + 'reed-hum-courses',
      newer + 'courses', newer + 'europe-sequence/courses', newer + 'reed-path/courses'].flatMap(intake);
    const all = ['panel/books', panel + 'reed-elective-books', panel + 'reed412-books', panel + 'reed-hum-books',
      newer + 'books', newer + 'europe-sequence/euro-books', newer + 'europe-sequence/animals-books',
      newer + 'reed-path/books'].flatMap(intake);
    const assigned = new Set();
    function attach(c, id) {
      for (const r of all.filter(r => r.course_key === id)) {
        book(c, r, r.book, r.author_or_editor, r.relationship, r.edition_or_portion, r.locator, r.url);
      }
      assigned.add(id);
    }
    const plan = intake(newer + 'reed-path/historical-path');
    for (const r of plan) {
      const code = r.course.split(' ').slice(0, 2).join(' ');
      const key = lists.find(s => s.course === code && s.term === r.term && s.institution === 'Reed College')?.course_key;
      const c = section(reed, key || slug('reed-' + code), code, r.course.slice(code.length + 1) || 'Senior thesis', r.term,
        r.instructor, r.syllabus_source || r.section_source, [r.distribution, r.slot_evidence].filter(Boolean).join('. '), r.slot);
      if (key) attach(c, key);
      else gap(c, code === 'HIST 470' ? 'Each thesis has its own bibliography.' :
        'CRN ' + r.section_or_crn + ' identifies the section. The reading list for this term is missing.');
    }
    for (const s of lists) {
      if (assigned.has(s.course_key)) continue;
      const p = {'University of Chicago': chicago, 'Reed College': other, 'University of Mississippi': 'olemiss-history-other'}[s.institution];
      assert.ok(p, s.institution);
      const code = s.course + (s.section && s.section !== 'unspecified' ? ' · ' + s.section : '');
      const c = section(p, 'panel-' + s.course_key, code, s.course_title, s.term, s.instructor, s.url, s.coverage);
      attach(c, s.course_key);
    }
    assert.ok(all.every(r => assigned.has(r.course_key)));
    path(reed, 'Reed College', 'Six History courses, HUM 210 and a thesis', '2010–14 example',
      plan.at(-1).section_source, 'Four of the six History courses have lists, including the junior seminar. Both terms of the separate humanities requirement have lists. The two senior electives lack independent registrar and credit confirmation. The thesis depends on the student.', 'historical_selection');
    alternatives('Reed College', other, 'Other History and Humanities sections', 'Earlier and later syllabi span Colonial America, the British Empire and modern humanities. Dates inferred from files are marked.');
    path(chicago, 'University of Chicago', 'Surveys, electives and research colloquia', 'Historical course collection',
      'https://history.uchicago.edu/undergraduate-study/academics/major',
      'A partial collection across years. HIST 29651 is a confirmed junior colloquium. The 2019 and 2023 colloquium numbers, a dated HIST 29803 list and an approved field remain open. A civilization sequence may satisfy general education instead of the major.');
    alternatives('University of Mississippi', 'olemiss-history-other', 'Other adoptions and historical syllabi',
      'Compare Fall 2026 bookstore choices between sections. Earlier syllabi follow, with their original codes. The 2009 research seminar predates the current capstone options.');
  }

  function grinnell() {
    const id = 'grinnell-history-other';
    const courses = intake('grinnell/courses');
    for (const s of courses) {
      const related = intake('grinnell/books').concat(intake('grinnell/secondary-reading'))
        .filter(r => r.key === s.key && !covered.has(r.provenance));
      if (!related.length) continue;
      const c = section(id, 'grinnell-' + s.key, s.section, s.title, s.term, s.instructor, s.syllabus,
        s.path_slot, s.key === '100cohn' ? 'Other section' : 'Further reading and reference');
      for (const r of related) {
        book(c, r, r.title || r.book_as_identified_in_syllabus, r.author_or_editor || r.author_editor_or_contributor_as_given,
          r.status_and_scope || 'Syllabus reading evidence', r.assigned_portion_or_list_evidence, r.locator, r.source_url);
      }
    }
    for (const s of intake('third-pass/grinnell/courses')) {
      const c = section(id, 'grinnell-alt-' + s.section, 'HIS ' + s.section, s.title, s.term, s.instructor,
        s.syllabus_url, s.major_slot);
      for (const r of intake('third-pass/grinnell/books').filter(r => r.section === s.section && r.term === s.term))
        book(c, r, r.book, r.author_editor_or_chapter_contributor, 'Syllabus reading evidence', r.assigned_portion, r.locator, r.source_url);
    }
    alternatives('Grinnell College', id, 'Other sections and further reading',
      'Compare introductory sections and seminars. Optional and reference titles from the main path appear separately here.');
  }

  function simpleSyllabus() {
    const fsu = 'fsu-history-other', miami = 'miami-history-other';
    for (const s of intake('fsu/sections')) {
      const remaining = intake('fsu/books').filter(r => r.source_url === s.source_url && !covered.has(r.provenance));
      if (!remaining.length) continue;
      const c = section(fsu, 'fsu-alt-' + slug(s.course_and_section), s.course_and_section, s.course_title, s.term,
        s.syllabus_editor && s.syllabus_editor + ' (listed editor)', s.source_url, s.review_status,
        s.path_slot ? 'Additional listing for a selected section' : 'Other section');
      for (const r of remaining) book(c, r, [r.title, r.subtitle_as_listed].filter(Boolean).join(': '), r.author_or_editor_as_listed,
        r.assignment, r.assigned_portion, r.source_locator, r.source_url,
        [r.edition_as_listed, r.publisher_as_listed].filter(Boolean).join(' · '), r.isbn_as_listed);
    }
    alternatives('Florida State University', fsu, 'Other sections and recommendations',
      'Additional Fall 2026 book and pamphlet listings. Some sections have only a partial list. Recommendations for the selected courses stay separate from the required list.');
    const byURL = new Map();
    for (const r of intake('follow-up/miami/books')) {
      if (covered.has(r.provenance)) continue;
      if (!byURL.has(r.source_url)) {
        const editor = intake('miami/sections').find(s => s.source_url === r.source_url)?.listed_editors;
        byURL.set(r.source_url, section(miami, 'miami-alt-' + slug(r.section + '-' + r.term.split(' ')[0]),
          r.section, r.course, r.term, editor && editor + ' (listed editor)', r.source_url, r.placement));
      }
      book(byURL.get(r.source_url), r, r.title, r.author, r.status, r.extent, r.locator, r.source_url, r.edition_date_isbn);
    }
    alternatives('Miami University, Ohio', miami, 'Other sections in fall and winter',
      'Additional 2026–27 offerings show how materials differ across sections. Course numbers alone do not establish a distribution designation.');
  }

  mississippiValley();
  mississippi();
  panel();
  grinnell();
  simpleSyllabus();
}
