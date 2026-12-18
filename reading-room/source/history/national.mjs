// Editorial intake is explicit. Neither search hits nor index entries can add books.
import assert from 'node:assert/strict';
import {rows} from './intake.mjs';

export const national = 'planning/2026-12-18-history/';
export const collections = ['wi','midwest','portals','south','northeast','texas','greatlakes','west','eastern'];

export function addNational(paths, courses, books, gaps, copies) {
  const courseIds = new Set(courses.map(c => c.course));
  const schoolNames = new Set(paths.map(p => p.school));
  for (const folder of collections) {
    const input = national + folder + '/';
    const programs = new Map();
    for (const {slug, school, catalog, scope} of rows(input + 'schools.tsv')) {
      assert.ok(!programs.has(slug) && !schoolNames.has(school), school);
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
      courses.push(section);
    }
    const remaining = new Set(sections.keys());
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
      } else if (/^The American Yawp(?:$|:)/i.test(r.title)) {
        copies.push({reading:id, label:'Read The American Yawp online', url:'https://www.americanyawp.com/',
          detail:'Open textbook. Check the syllabus for the volume and chapter numbers.'});
      }
    }
    assert.deepEqual([...remaining], [], 'Section lacks a reading');
    for (const path of programs.values()) assert.ok(path.expected_courses, path.id);
  }
  copies.push(...rows(national + 'access/copies.tsv'));
}
