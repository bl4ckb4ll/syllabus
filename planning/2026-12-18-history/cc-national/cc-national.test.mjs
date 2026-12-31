import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {acquire, basename, readRange} from './cc-ranges.mjs';
import {extract} from './cc-extract.mjs';
import {directory, kindOf} from './cc-join.mjs';
import {pointer} from '../../../reading-room/source/history/history-cdx.mjs';

test('range verification requires exact returned positions and byte count', async t => {
  const dir = mkdtempSync(join(tmpdir(),'cc-history-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const r = {file:'cdx-00001.gz',start:5,end:7};
  const response = (body,range,status=206) => async () =>
    new Response(body,{status,headers:{'content-range':range}});
  for (const result of [response('abc','bytes 6-8/10'), response('abc','bytes 5-7/10',200),
      response('ab','bytes 5-7/10'),response('abcd','bytes 5-7/10')]) {
    assert.equal((await acquire(dir,r,result)).status,'failed');
    assert.ok(!existsSync(join(dir,basename(r))));
  }
  assert.equal((await acquire(dir,r,response('abc','bytes 5-7/10'))).status,'verified');
  assert.equal(readRange(dir,r).bytes.toString(),'abc');
});

test('concatenated CDX gzip members retain line numbers and exclude redirects and login URLs', async () => {
  const line = (path,status) => 'edu,u)/'+path+' 20261101203040 '+JSON.stringify({url:'https://u.edu/'+path,status})+'\n';
  const c = await extract(Buffer.concat([
    gzipSync(line('hist105.pdf',200) + line('hist106.pdf',302)),
    gzipSync(line('login/hist107.pdf',200) + line('history/syllabi',200))
  ]));
  assert.equal(c.edu,4);
  assert.deepEqual(c.rows.map(([n])=>n),[1,4]);
});
test('separate sites and ambiguous shared NCES domains', () => {
  const frame = directory(['www2.x.edu','x.edu','campus.x.edu'].map((domain,i) =>
    ({unitid:String(100000+i),status:'first',domain})));
  assert.equal(frame.match('hist.x.edu').size,2);
  assert.equal(frame.match('hist.campus.x.edu').size,1);
  assert.deepEqual(frame.match('otherx.edu'),[]);
  assert.deepEqual(frame.match('x.edu.other.org'),[]);
});
test('history signals exclude art history, MIT medical HST, news and known non-course records', () => {
  for (const url of ['https://u.edu/history/syllabi','https://u.edu/HIST%201230/syllabus.pdf',
    'https://ocw.mit.edu/courses/21h-001-name/pages/syllabus/'])
    assert.equal(kindOf(url),'history_syllabus');
  for (const url of ['https://u.edu/history/2010_minutes.pdf','https://u.edu/arthistory/syllabi',
    'https://history.u.edu/news/syllabus','https://ocw.mit.edu/courses/hst-521-test/pages/syllabus/',
    'https://u.edu/hist-200.pdf?token=abcd','https://hist231.u.edu/robots.txt'])
    assert.equal(kindOf(url),undefined);
});
const input = name => readFileSync(new URL(name,import.meta.url),'utf8').trimEnd().split('\n');
const data = name => {
  const [header,...lines] = input(name+'.tsv');
  const keys = header.split('\t');
  return lines.map(line=>Object.fromEntries(line.split('\t').map((v,i)=>[keys[i],v])));
};
test('reviewed November 2026 counts, byte receipts and retained CDXJ pointers agree', () => {
  const ranges = data('output/ranges'), counts = data('output/counts'), candidates = data('output/candidates');
  const original = input('output/pointers.cdxj');
  const frame = directory([2024,2025].flatMap(y=>data('../frame/institutions'+y)));
  assert.equal(ranges.length,30);
  assert.equal(ranges.reduce((s,r)=>s+ +r.edu,0),19561974);
  assert.equal(ranges.reduce((s,r)=>s+ +r.records,0),19562061);
  assert.equal(ranges.reduce((s,r)=>s+ +r.blocks,0),6521);
  for (const [i,r] of ranges.entries()) {
    assert.equal(+r.range_no,i);
    assert.equal(r.http,'206');
    assert.equal(r.range,r.content_range.split('/')[0].replace(' ','='));
    assert.match(r.sha256,/^[a-f0-9]{64}$/);
    if (i && r.url === ranges[i-1].url)
      assert.equal(+r.range.slice(6).split('-')[0],+ranges[i-1].range.split('-')[1]+1);
  }
  assert.equal(frame.campuses.size,6167);
  assert.equal(counts.length,6167);
  assert.deepEqual(new Set(counts.map(c=>c.unitid)), new Set(frame.campuses.keys()));
  assert.equal(candidates.length,335);
  assert.equal(original.length,323);
  assert.equal(counts.filter(c=>c.frame==='reported' && +c.total>0).length,17);
  assert.equal(counts.filter(c=>c.frame==='no_row' && +c.total>0).length,12);
  assert.equal(new Set(candidates.map(c=>c.pointer_line)).size,original.length);
  for (const c of candidates) {
    assert.ok(+c.record_no > 0 && +c.record_no <= +ranges[c.range_no].records);
    const p = pointer(original[+c.pointer_line-1]);
    assert.equal(c.url,p.url);
    assert.equal(c.capture,p.timestamp);
    assert.equal(c.kind,kindOf(c.url));
    const matched = frame.match(new URL(c.url).hostname);
    assert.ok(matched.has(frame.campuses.get(c.unitid)));
    assert.equal(matched.size,+c.shared_units);
  }
  for (const c of counts) {
    const matches = candidates.filter(r=>r.unitid===c.unitid);
    assert.equal(c.frame,frame.campuses.get(c.unitid).reported ? 'reported':'no_row');
    assert.equal(+c.total,matches.length);
    for (const kind of ['history_syllabus','course_file','history_readings'])
      assert.equal(+c[kind],matches.filter(r=>r.kind===kind).length);
    assert.equal(new Set(matches.map(r=>r.url)).size,+c.total);
    if (matches.length) assert.ok(+c.captured > 0);
  }
});
