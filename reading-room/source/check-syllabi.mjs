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

test('Changing reading portions and separate evidence categories survive filtering',()=>{
  const {entries,index}=guide.collection(loadGuide());
  const find=criteria=>guide.filterLists(entries,criteria);
  const reed=term=>find({school:'Reed College',query:'Homer Iliad '+term,status:'scheduled'});
  assert.deepEqual(reed('Fall 2017')[0].items.map(r=>r.portion),['Bks 1-6','Books 7-15','Books 16-20','Books 21-24']);
  assert.deepEqual(reed('Fall 2025')[0].items.map(r=>r.portion),['books 1, 2, 3 and 6','books 9, 18','books 22, 23, 24']);
  assert.equal(find({query:'Zhadan Depeche Mode',subject:'Ukrainian literature'}).flatMap(h=>h.items).length,4);
  const frank=find({school:'Texas A&M International University',query:'Frankenstein 2323 2026',status:'scheduled'});
  assert(frank.some(h=>h.items.some(r=>r.portion==='pp. 19–99')));
  assert(frank.some(h=>h.items.some(r=>r.portion==='pp. 5–99')));
  const evidence=find({assigned:true});
  assert(evidence.length>0);
  for (const {c,items} of evidence) {
    assert(c.term && !c.term.includes('2027') && c.kind!=='program list');
    assert(items.every(r=>r.status==='scheduled' || r.status==='required'));
  }
  assert(index.get('sf-sophomore-27').items.length>5);
  assert.equal(find({assigned:true,query:'Santa Fe 2027'}).length,0);
  assert.equal(find({assigned:true,status:'optional'}).length,0);
  assert.equal(find({query:'Ukrainian',subject:'Polish language'}).length,0);
});

test('An edition requires an explicit author and title mapping',()=>{
  const data=loadGuide();
  const find=()=>guide.filterLists(guide.collection(data).entries,{mobile:true,query:'Iliad',school:'Reed College'});
  const first=find()[0].items[0];
  assert.equal(first.phone.id,'iliad');
  const changed=loadGuide();
  const book=changed['arts-readings'].find(r=>r.course===first.course && r.title===first.title);
  book.author='A different author';
  const match=guide.collection(changed).index.get(first.course).items.find(r=>r.author===book.author);
  assert.equal(match.phone,undefined);
});

test('Reject missing locators, orphan or repeated rows, source conflicts and promoted program lists',()=>{
  const data=loadGuide();
  const rows=data['arts-readings'], lists=data['arts-courses'];
  const badRow=changes=>({...data,'arts-readings':[{...rows[0],...changes},...rows.slice(1)]});
  assert.throws(()=>verifyGuide(badRow({locator:''})),/locator/);
  assert.throws(()=>verifyGuide(badRow({course:'unlisted-course'})),/Unknown list/);
  assert.throws(()=>verifyGuide(badRow({status:'probable'})),/Unknown status/);
  assert.throws(()=>verifyGuide({...data,'arts-readings':[...rows,rows[0]]}),/Duplicate reading/);
  assert.throws(()=>verifyGuide(badRow({course:'sjc-list-senior',status:'required'})),/Program list/);
  assert.throws(()=>verifyGuide({...data,'arts-courses':lists.map(c=>c.id==='sf-freshman-26'?{...c,sha256:'0'.repeat(64)}:c)}),/Conflicting digests/);
  assert.throws(()=>verifyGuide({...data,'arts-courses':lists.map(c=>c.id==='sf-freshman-26'?{...c,source:'javascript:alert(1)'}:c)}),/HTTPS/);
});
