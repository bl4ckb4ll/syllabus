import test from 'node:test';
import assert from 'node:assert/strict';
import {candidates, discover} from './discover-history-syllabi.mjs';
import {isbns, lookup, readingISBNs} from './discover-archive.mjs';

const html = '<h2>Instructor Information</h2>' +
  '<app-heading-cell-container><app-heading-cell>Teacher</app-heading-cell>' +
  '<app-heading-cell>Email: private@example.org</app-heading-cell></app-heading-cell-container>' +
  '<h2>Required Textbooks and Readings</h2><app-heading-cell-container>' +
  '<app-heading-cell>Northup, <em>Twelve Years a Slave</em></app-heading-cell>' +
  '<app-heading-cell>Publication Date: 1853</app-heading-cell></app-heading-cell-container>' +
  '<h2>Calendar</h2><p>W Oct. 7 Game Session 5</p>' +
  '<p>Read: Common Sense and Plain Truth (pp. 160&ndash;192)</p>' +
  '<p>M Oct. 12 Game Session 6</p><p>Reread Common Sense and Plain Truth</p>' +
  '<table><tr><td>Week 11</td><td><ul><li>Ula Taylor</li><li>Women Anchoring the Nation of Islam</li></ul></td></tr></table>' +
  '<h2>Policies</h2><p>Ignore me</p>';

test('materials and calendar locations survive independently, including repeated readings', () => {
  const output = candidates(html);
  assert.equal(output[0].candidate, 'Teacher');
  assert.equal(output[1].candidate, 'Northup, Twelve Years a Slave | Publication Date: 1853');
  const reads = output.filter(row => row.candidate.includes('Plain Truth'));
  assert.deepEqual(reads.map(row => row.locator), ['W Oct. 7, block 2', 'M Oct. 12, block 4']);
  assert.match(reads[0].candidate, /160–192/);
  assert.match(output.at(-1).candidate, /Week 11 Ula Taylor Women Anchoring/);
  assert.doesNotMatch(JSON.stringify(output), /private@|Ignore me/);
  assert.throws(() => candidates('<html>Sign in</html>'), /No syllabus headings/);
});

const section = {visibility: 'general_public', family_name: 'syllabus',
  term_name: 'Fall Semester 2026-27', title: 'HST 362 A', code: 'test'};
const index = (items, page, total) => Buffer.from(JSON.stringify({items,
  pagination: {total, page, returned: items.length}}));

test('public selection follows pagination and records the source digest', async () => {
  const tasks = [];
  const rows = await discover('miami', {section: section.title}, async url => {
    tasks.push(url);
    if (url.includes('page=0')) return index([{...section, visibility: 'private', code: 'hidden'},
      {...section, term_name: 'Other', code: 'later'}], 0, 3);
    if (url.includes('page=1')) return index([section], 1, 3);
    return Buffer.from(html);
  });
  assert.equal(tasks.length, 3);
  assert.match(tasks[0], /subject_name=HST/);
  assert.equal(tasks.at(-1), 'https://syllabus.miamioh.edu/api2/doc-html/test');
  assert.match(rows[0].sha256, /^[a-f0-9]{64}$/);
  await assert.rejects(discover('miami', {}, () => index([], 0, 1)), /Incomplete pagination/);
});

test('10 and 13 digit ISBNs are normalized and checked, other product IDs excluded', () => {
  assert.deepEqual(isbns(['1250117127', '978-1-25011-712-0']), ['9781250117120']);
  assert.deepEqual(isbns('019068691X'), ['9780190686918']);
  assert.deepEqual(readingISBNs({edition: '2010, 978-1-25011-712-0'}), ['9781250117120']);
  assert.deepEqual(readingISBNs({portion: 'ISBN 019068691X, pp. 120–172'}), ['9780190686918']);
  assert.deepEqual(isbns('8220143930688 | 9781250117121'), []);
});

test('catalog matches require the ISBN in the result and remain subject to review', async () => {
  const records = [{id:'first', isbn:'9781250117120'}, {id:'second', isbn:'9780743202190'}, {id:'none'}];
  const rows = await lookup(records, async () => ({response: {numFound:2, start:0, docs:[
    {identifier:'bookA', isbn:['1250117127'], title:'Review volume and author'},
    {identifier:'bookB', isbn:'9780451524935'}
  ]}}));
  assert.deepEqual(rows.map(row => row.status), ['review','no match','missing']);
  assert.equal(rows[0].identifier,'bookA');
});
