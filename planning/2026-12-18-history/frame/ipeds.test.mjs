import test from 'node:test';
import assert from 'node:assert/strict';
import {projectHistory, summarize, verify} from './ipeds.mjs';

const directory = [
  'UNITID,INSTNM,STABBR,WEBADDR,CITY,SECTOR,CYACTIVE,ICLEVEL',
  '100001,"College, ""A""",SC,https://www.sample.edu/program,Town,1,1,1',
  '100002,College B,SC,branch.sample.edu,Town,1,1,1',
  '100003,College C,PR,,Town,1,1,1',
  '100004,College D,CA,Sample.edu,Town,1,1,1'
].join('\r\n');
const header = 'UNITID,CIPCODE,MAJORNUM,AWLEVEL,XCTOTALT,CTOTALT\n';
const records = [
  '100001,54.0101,1,5,R,6',
  '100001,54.0105,1,5,R,4',
  '100001,54.0101,2,5,R,3',
  '100002,54.0104,1,5,R,0',
  '100002,54.0104,2,5,R,1',
  '100003,54.0199,1,5,R,0',
  '100004,54.0101,1,7,R,12',
  '100004,50.0703,1,5,R,9',
  '100004,54,1,5,R,15'
];
test('quoted names, missing websites, secondary counts and explicit zero stay distinct', () => {
  const rows = projectHistory(directory,header + records.join('\n'));
  assert.equal(rows[0].institution,'College, "A"');
  assert.deepEqual(rows.map(r => r.domain),['sample.edu','branch.sample.edu','','sample.edu']);
  assert.deepEqual(rows.map(r => r.status),['first','second_only','zero','no_row']);
  assert.deepEqual([rows[0].first, rows[0].second, rows[0].general, rows[0].specialized],[10,3,6,4]);
});
test('the union uses UNITID, retaining a first-major signal from either year', () => {
  const a = projectHistory(directory,header + records.join('\n'));
  const b = projectHistory(directory,header + '100002,54.0108,1,5,R,3');
  const totals = {directory:4,first:2,second_only:0,zero:1,no_row:1,any:3,general:1,specialized_only:1};
  assert.deepEqual(summarize([...a,...b]),totals);
  assert.deepEqual(summarize([...b,...a]),totals);
});
test('reject duplicate, unlinked, new or imputed rows and changed source bytes', () => {
  for (const bad of [records[0],'999999,54.0101,1,5,R,1','100004,54.0900,1,5,R,1','100004,54.0101,1,5,I,4'])
    assert.throws(() => projectHistory(directory,header + records.concat(bad).join('\n')));
  assert.throws(() => verify(Buffer.from('abc'),3,'0'.repeat(64),'fixture'),/SHA-256/);
});
