import test from 'node:test';
import assert from 'node:assert/strict';
import {calendar, check, supplementalLinks} from './midwest.mjs';

test('published occurrences retain their declared digest scope', () => check());
test('a purchase recommendation alone is insufficient', () => {
  const syllabus = '<p>Books Recommended for Purchase:</p><p>Buy this</p><p>SYLLABUS</p>' +
    '<p>Sept. 6: Lecture</p><p>Assigned</p><p>Recommended:</p><p>Optional</p>' +
    '<p>Oct. 1: Seminar</p><p>Second assignment</p>';
  assert.deepEqual(calendar(syllabus),[
    {date:'Sept. 6',item:'Assigned'}, {date:'Oct. 1',item:'Second assignment'}
  ]);
  assert.throws(() => calendar('<p>Books recommended for purchase:</p><p>Title</p>'), /Missing schedule/);
});
test('supplements require their own heading', () => {
  assert.throws(() => supplementalLinks('<table><tr><p>Title</p></tr></table>', 'https://open.umich.edu'), /Missing supplemental list/);
});
