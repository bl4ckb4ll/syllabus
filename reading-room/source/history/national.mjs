// Editorial intake is explicit. Neither search hits nor index entries can add books.
import assert from 'node:assert/strict';
import {arrangeExample,orderedSections} from './major-examples.mjs';
import {rows} from './intake.mjs';

export const expansion = 'planning/2026-12-21-history/';
export const national = 'planning/2026-12-18-history/';
export const collections = ['wi','midwest','portals','south','northeast','texas','greatlakes','west','eastern'];

export const followup = ["atlantic","interior","newengland","pacific","plains","prairie","local","chattanooga","puerto"];
export const later = national+'followup/';

export function addNational(paths, courses, books, gaps, copies) {
  const courseIds = new Set(courses.map(c => c.course));
  const schoolNames = new Set(paths.map(p => p.school));
  const original = [...collections, ...followup.map(f=>'followup/'+f), 'followup/alaska'];
  for (const input of [...original.map(folder=>national+folder+'/'), expansion+'recovery/', expansion+'portals/', expansion+'batch/']) {
    const programs = new Map();
    // Additional sections retain the original Fairbanks school and course order.
    const supplemental = input===later+'alaska/';
    if (supplemental) programs.set('uaf',paths.find(p=>p.id==='uaf-history-samples'));
    for (const {slug, school, catalog, scope} of supplemental ? [] : rows(input + 'schools.tsv')) {
      assert.ok(!programs.has(slug), slug);
      if ([expansion+'portals/', expansion+'batch/'].includes(input) && schoolNames.has(school)) {
        // Reuse an identified collection, preserving every existing section ID.
        const path = paths.find(p=>p.id===slug+'-history-samples');
        assert.ok(path && path.kind==='collection' && path.school===school, school);
        programs.set(slug,path);
        continue;
      }
      assert.ok(!schoolNames.has(school), school);
      schoolNames.add(school);
      const path = {id:slug + '-history-samples', school, catalog, scope, kind:'collection',
        title:'Selected History sections', cohort:'Course examples', expected_courses:0, expected_credits:0};
      programs.set(slug, path);
      paths.push(path);
    }
    const sections = new Map();
    for (const c of rows(input + 'courses.tsv')) {
      const path = programs.get(c.slug);
      assert.ok(path && !courseIds.has(c.course), c.course);
      assert.match(c.sha256, /^[0-9a-f]{64}$/, c.course);
      courseIds.add(c.course);
      const section = {...c, path:path.id, order:++path.expected_courses, requirement_slot:'Section sample'};
      sections.set(c.course,section);
    }
    const remaining = new Set(sections.keys());
    for (const program of programs.values()) arrangeExample(input,program,sections,paths,gaps);
    courses.push(...orderedSections(programs,sections));
    const file = input + 'readings.tsv';
    for (const [i, r] of rows(file).entries()) {
      const section = sections.get(r.course);
      assert.ok(section, file + ' ' + r.course);
      const id = r.course + '-r' + (i + 2);
      books.push({...r, id, path:section.path, provenance:file + '#L' + (i + 2)});
      remaining.delete(r.course);
      if (/^The American Yawp Reader$/i.test(r.title)) {
        copies.push({reading:id, label:'Read The American Yawp Reader online', url:'https://www.americanyawp.com/reader/',
          detail:'Primary sources organized by chapter.'});
      } else if (r.course==='uam-1023' && r.title==='World History, Volume 2: From 1400') {
        copies.push({reading:id,label:'Read World History, Volume 2 at OpenStax',
          url:'https://openstax.org/details/books/world-history-volume-2',detail:'The instructor links the free online edition.'});
      } else if (/^The American Yawp(?:$|:)/i.test(r.title)) {
        copies.push({reading:id, label:'Read The American Yawp online', url:'https://www.americanyawp.com/',
          detail:'Open textbook. Check the syllabus for the volume and chapter numbers.'});
      }
    }
    assert.deepEqual([...remaining], [], 'Section lacks a reading');
    for (const path of programs.values()) assert.ok(path.expected_courses, path.id);
  }
  copies.push(...rows(national + 'access/copies.tsv'), ...rows(later + 'access/copies.tsv'), ...rows(expansion + 'access/copies.tsv'),
    ...rows(expansion + 'batch/editions/copies.tsv'));
}
