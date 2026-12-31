import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extract, locate} from './extract.mjs';

test('item locators retain recommendations in notes under a required heading',()=>{
  const example=`<h2>Instructor Information</h2>
<app-heading-cell-container><app-heading-cell>Name</app-heading-cell></app-heading-cell-container>
<h2>Required Course Materials</h2>
<app-heading-cell-container><app-heading-cell>History Reader</app-heading-cell>
<app-heading-cell>Notes Recommended not required</app-heading-cell></app-heading-cell-container>
<h2>Recommended Materials</h2>
<app-heading-cell-container><app-heading-cell>Archive</app-heading-cell></app-heading-cell-container>`;
  const doc=extract(example);
  assert.equal(doc.blocks.length,2);
  assert.deepEqual(locate(doc,'Required Course Materials, item 1'),['History Reader | Notes Recommended not required']);
  assert.deepEqual(locate(doc,'Recommended Materials, item 1'),['Archive']);
  assert.deepEqual(locate(doc,'Required Course Materials, item 2'),[]);
  assert.deepEqual(locate(doc,'Instructor Information, item 1'),[]);
});

test('calendar and plain-text selectors keep distinct coordinates and source order',()=>{
  const body='<h2>Schedule</h2><p>Week 2</p><p>A. Writer, Chapter 3</p>';
  const doc=extract(body);
  assert.deepEqual(locate(doc,'Schedule, Week 2, block 2'),['A. Writer, Chapter 3']);
  assert.deepEqual(locate(doc,'Schedule, text line 3'),['A. Writer, Chapter 3']);
  assert.deepEqual(locate(doc,'text line 3'),['A. Writer, Chapter 3']);
  assert.deepEqual(locate(doc,'text line 0'),[]);
  assert.deepEqual(locate(extract('<p>History Reader</p>'),'text line 1'),['History Reader']);
  assert.deepEqual(locate(extract(body+body),'Schedule, Week 2, block 2'),['A. Writer, Chapter 3','A. Writer, Chapter 3']);
});
