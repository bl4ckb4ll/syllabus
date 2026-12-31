import test from 'node:test';
import assert from 'node:assert/strict';
import {discover} from './discover-uw.mjs';
test('use current sitemap addresses, exclude graduate and unrelated courses', () => {
  const base = 'https://history.wisc.edu/syllabi-library/';
  const pages = ['history-101-american-history','history-101-american-history','history-101-alternate','history-940-seminar-american-history-1900-1945','hsmt-101'];
  const xml = pages.map(slug => '<loc>'+base+slug+'/</loc>').join('');
  const stale = '<a href="https://history.wisc.edu/old/history-101-american-history/">History 101 &#8211; U.S.</a>';
  assert.deepEqual(discover(xml,[['100.html',stale]]),[
    ['HISTORY 101','','',base+'history-101-alternate/'],
    ['HISTORY 101','History 101 – U.S.','100.html',base+'history-101-american-history/']
  ]);
});
