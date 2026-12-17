import assert from 'node:assert/strict';
import {test} from 'node:test';
import {edition,loadGuide,verifyGuide} from './syllabus-edition.mjs';
import guide from '../web/syllabi.js';
import {Script} from 'node:vm';

test('Readers can find a shared assignment, place or accented name',()=>{
  const {syllabi} = loadGuide();
  const ids = query => guide.matches(syllabi,query).map(r=>r.id);
  assert.deepEqual(ids('Homestead'),['rutgers','florida-labor']);
  assert.deepEqual(ids('PHIL 1301 Apology'),['port-arthur','dallas','san-antonio']);
  assert.deepEqual(ids('San Jose Lu Xun'),['san-jose']);
  assert.deepEqual(ids('Eliot waste land'),['yale','mit-poetry']);
  assert.deepEqual(ids('SSC 301 Contemporary Issues'),[]);
  assert.equal(ids('').length,syllabi.length);
});

test('The standalone file has a working contents list without scripts and carries its own data',()=>{
  const data=loadGuide();
  const document=edition(data);
  const [markup,script]=document.split('<script>');
  new Script(script.split('</script>')[0]);
  for (const [,target] of markup.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(markup.includes('id="'+target+'"'),target);
  }
  assert.ok(!markup.includes('src="assets/'));
  assert.ok(!markup.includes('url(\'assets/'));
  assert.equal([...markup.matchAll(/<article class="sg-course"/g)].length,data.syllabi.length);
});

test('Public editions preserve the source, document kind and catalog gap',()=>{
  const data=loadGuide();
  const page=verifyGuide(data);
  assert.match(page,/10 of 10 syllabi/);
  assert.match(page,/9 of 10 syllabi/);
  assert.match(page,/SSC 301 · Contemporary Issues.*\s+.*Catalog only/);
  assert.match(page,/Proposed changes · adoption unknown/);
  for (const topic of data['syllabus-topics']) {
    const pair=guide.pairPage(data.syllabi,topic.left,topic.right);
    for (const row of data.syllabi.filter(r=>[topic.left,topic.right].includes(r.id))) {
      const urls = [...pair.matchAll(/href="(https:[^"]+)"/g)].map(m=>m[1].replaceAll('&amp;', '&'));
      assert.ok(urls.includes(row.syllabus_url) && urls.includes(row.role_url), row.id);
    }
  }
  assert.match(guide.pairPage(data.syllabi,'reed','reed'),/different courses/);
});
test('A missing reading cannot become a syllabus through a catalog, repeated course or mismatched path',()=>{
  const data=loadGuide();
  const row=data.syllabi[0];
  const wrong=changes=>({...data,syllabi:[{...row,...changes},...data.syllabi.slice(1)]});
  assert.throws(()=>verifyGuide(wrong({syllabus_url:row.role_url})),/Program source/);
  assert.throws(()=>verifyGuide(wrong({locator:''})),/missing locator/);
  assert.throws(()=>verifyGuide(wrong({syllabus_url:'javascript:alert(1)'})),/syllabus_url/);
  const fake={...row, id:'ssc-301', topic:'degree', syllabus_url:'https://example.org/placeholder'};
  assert.throws(()=>verifyGuide({...data,syllabi:[...data.syllabi,fake]}),/catalog-only gap/);
  const core=data['syllabus-paths'][0];
  core.humanities='bls-300 bls-300';
  assert.throws(()=>verifyGuide(data),/Repeated degree slot/);
  core.humanities='bls-300 ssc-350';
  assert.throws(()=>verifyGuide(data),/Wrong degree slot/);
});
