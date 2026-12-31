import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {project} from './lookup.mjs';
import {parseReadings} from '../../../../reading-room/source/history/discover-archive-title.mjs';
import {rows,data} from '../../../../reading-room/source/history/intake.mjs';

const read=name=>readFileSync(new URL(name+'.tsv',import.meta.url),'utf8');
const books=parseReadings(read('../readings'));
test('every approved edition replays against its evidence and the current assignments',()=>{
  const result=project(books);
  assert.equal(read('copies'),result.copies);
  assert.equal(read('phone'),result.phone);
  const ids=new Set(books.map(r=>r.id));
  const phone=rows(data+'phone-links.tsv').filter(r=>ids.has(r.id));
  const copies=rows(data+'degree-path-copies.tsv').filter(r=>ids.has(r.reading));
  for(const row of phone) assert(result.phone.includes('\n'+row.id+'\t'+row.reader+'\n'));
  assert.equal(phone.length,result.phone.trimEnd().split('\n').length-1);
  for(const line of result.copies.trimEnd().split('\n').slice(1)){
    const [reading,label,url,detail]=line.split('\t');
    assert.equal(copies.filter(r=>r.reading===reading && r.url===url).length,1,reading);
    assert(copies.some(r=>r.reading===reading&&r.url===url&&r.label===label&&r.detail===detail));
  }
});
test('title resemblance, a changed edition and the wrong passage cannot inherit approval',()=>{
  const [columns,...lines]=read('review').trimEnd().split('\n');
  const review=lines.map(line=>Object.fromEntries(columns.split('\t').map((k,i)=>[k,line.split('\t')[i]])));
  const sample={...review.find(row=>row.method==='phone'),id:'sample'};
  assert(project([sample]).phone.includes('\nsample\t'));
  const empty=project([]);
  assert.equal(project([{...sample,portion:'A newly added introduction'}]).phone,empty.phone);
  assert.equal(project([{...sample,title:'An account of '+sample.title}]).phone,empty.phone);
  const isbn={...review.find(row=>row.method==='isbn'),id:'sample'};
  assert(project([isbn]).copies.includes('https://archive.org/details/'));
  for(const field of ['title','author','edition','isbn'])
    assert.deepEqual(project([{...isbn,[field]:isbn[field]+' changed'}]),empty);
});
