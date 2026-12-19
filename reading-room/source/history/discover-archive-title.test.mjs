import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {findCopies, parseReadings} from './discover-archive-title.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const record = {title:'The Story of American Freedom', author:'Eric Foner'};
const catalog = (docs, numFound = docs.length) => Buffer.from(JSON.stringify({response:{start:0, numFound, docs}}));

test('stable IDs are preserved and a school intake derives IDs from the physical line', () => {
  const input = 'course\tauthor\ttitle\tisbn\r\na\tAlex Haley\tRoots\t\r\nb\tAlex Haley\tRoots\t\r\n';
  assert.deepEqual(parseReadings(input).map(r => r.id), ['a-r2', 'b-r3']);
  const withID = 'id\tauthor\ttitle\nfirst\tEric Foner\tA book\n';
  assert.equal(parseReadings(withID)[0].id, 'first');
  assert.throws(() => parseReadings(input + 'broken'), /column count/);
  assert.throws(() => parseReadings(withID + 'first\tSomeone\tAnother\n'), /repeated ID/);
});

test('an ISBN, including one in a portion, takes priority. Missing authors are skipped', async () => {
  const rows = [{id:'first', ...record, isbn:'9781250117120'},
    {id:'second', ...record, portion:'ISBN 019068691X, pp. 120–172'},
    {id:'third', title:'History', author:''}];
  assert.deepEqual(await findCopies(rows, () => assert.fail('unnecessary request')), []);
});

test('a shared query preserves separate assignments, access warnings and digests', async () => {
  const first = {title:'Story of American freedom', creator:['Foner, Eric']};
  const bytes = catalog([{...first, identifier:'volumeA', 'access-restricted-item':true},
    {...first, identifier:'volumeB'}, {...first, identifier:'volumeC', creator:'Someone else'},
    {...first, identifier:'../invalid'}, {...first, identifier:'volumeD', title:'Other work'}, first]);
  const tasks = [];
  const rows = await findCopies([{id:'first', ...record}, {id:'second', ...record, isbn:'9781250117121'}], url => {
    tasks.push(url);
    return bytes;
  });
  assert.equal(tasks.length, 1);
  assert.equal(new URL(tasks[0]).searchParams.get('q'), 'mediatype:texts AND ((title:"story of american freedom" AND creator:"foner"))');
  assert.deepEqual(rows.map(r => [r.reading, r.identifier]), [
    ['first','volumeA'], ['first','volumeB'], ['second','volumeA'], ['second','volumeB']]);
  assert.equal(rows[0].access, 'Access restricted');
  assert.equal(rows[1].access, 'Access unverified');
  assert.ok(rows.every(r => r.status === 'review' && r.page === 1 && r.pages === 1 &&
    r.query === digest(tasks[0]) && r.batch_hash === digest(bytes)));
});

test('later pages keep their own evidence and a miss is emitted only after the last page', async () => {
  const input = [{id:'first', ...record}, {id:'second', author:'Alan Taylor', title:'American Colonies'}];
  const tasks = [];
  const first = catalog(Array.from({length:250}, (_,i) => ({identifier:'unrelated'+i, title:'Another book'})), 251);
  const last = Buffer.from(JSON.stringify({response:{numFound:251, start:250,
    docs:[{identifier:'volumeA', title:record.title, creator:record.author}]}}));
  const matches = await findCopies(input, url => {
    tasks.push(url);
    return tasks.length === 1 ? first : last;
  });
  assert.deepEqual(tasks.map(url => new URL(url).searchParams.get('page')), ['1','2']);
  assert.deepEqual(matches.map(r => [r.reading, r.status, r.page, r.pages]),
    [['first','review',2,2], ['second','no candidate',1,2]]);
  assert.equal(matches[0].identifier,'volumeA');
  assert.equal(matches[0].query,digest(tasks[1]));
  assert.equal(matches[0].batch_hash,digest(last));
});

test('incomplete, changing or invalid results stop the search', async () => {
  const input = [{id:'first', ...record}];
  await assert.rejects(findCopies(input, () => catalog([{title:'Another book'}], 251)), /Incomplete/);
  const first = catalog(Array(250).fill({}), 251);
  await assert.rejects(findCopies(input, () => first), /Unexpected response/);
  await assert.rejects(findCopies(input, url => new URL(url).searchParams.get('page') === '1'
    ? first : JSON.stringify({response:{start:250, numFound:250, docs:[]}})), /changing/);
  await assert.rejects(findCopies(input, () => '{}'), /Unexpected response/);
});

const isbnOutput = 'reading\tisbn\tidentifier\tassigned_title\tassigned_author\tstatus\n';
const misses = 'first\t9781250117120\t\tThe Story of American Freedom\tEric Foner\tno match\n';
const isbnRows = [{...record,id:'first',isbn:'9781250117120'}];
test('a separate title pass recovers only explicit ISBN misses and keeps edition context', async () => {
  const catalogResponse = catalog([{identifier:'candidate1',title:record.title,creator:'Foner, Eric'}]);
  const rows = [{...isbnRows[0],edition:'2002'}, {...record,id:'other'}];
  const result=await findCopies(rows, async()=>catalogResponse, isbnOutput+misses+
    'other\t\t\tThe Story of American Freedom\tEric Foner\tmissing\n');
  assert.deepEqual(result.map(r=>[r.reading,r.identifier,r.edition]),[['first','candidate1','2002']]);
  const multiple = [{...isbnRows[0],isbn:'9781250117120, 9780743202190'}];
  assert.deepEqual(await findCopies(multiple,async()=>catalogResponse,isbnOutput+misses+
    'first\t9780743202190\texact1\tThe Story of American Freedom\tEric Foner\treview\n'),[]);
});
test('invalid, incomplete or mismatched ISBN result sets fail before title lookup', async () => {
  const forbidden=()=>{throw Error('unexpected lookup')};
  await assert.rejects(findCopies(isbnRows,forbidden,isbnOutput),/Missing ISBN result/);
  await assert.rejects(findCopies(isbnRows,forbidden,isbnOutput+misses.replace('Foner','Anderson')),/Mismatched/);
  await assert.rejects(findCopies(isbnRows,forbidden,isbnOutput+misses.replace('no match','unavailable')),/Unconfirmed/);
  await assert.rejects(findCopies(isbnRows,forbidden,isbnOutput+misses+misses.replace('no match','review').replace('\t\t','\titem1\t')),/Unconfirmed/);
});
