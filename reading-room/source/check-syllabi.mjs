import assert from 'node:assert/strict';
import {test} from 'node:test';
import {edition,loadCaptures,loadGuide,verifyGuide,verifyRegions} from './syllabus-edition.mjs';
import {verifyCache} from './regional/verify-cache.mjs';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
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

test('Regional coverage counts list evidence separately from catalog-only schools and broader surveys',()=>{
  const {entries,programs}=guide.collection(loadGuide());
  const regional=entries.filter(c=>c.region);
  const counts=(lists,filter={})=>{
    const hits=guide.filterLists(lists,filter);
    return [hits.length,hits.flatMap(h=>h.items).length,new Set(hits.map(h=>h.c.institution)).size];
  };
  assert.deepEqual(counts(regional.filter(c=>c.region.batch==='earlier')),[21,530,9]);
  assert.deepEqual(counts(regional.filter(c=>c.region.batch==='expansion')),[75,1620,17]);
  assert.deepEqual(counts(regional.filter(c=>c.region.batch==='2026-12-30')),[24,768,18]);
  assert.deepEqual(counts(regional),[120,2918,34]);
  assert.deepEqual(counts(regional,{country:'US'}),[105,2704,31]);
  assert.deepEqual(counts(regional,{country:'CZ'}),[1,10,1]);
  assert.deepEqual(counts(regional,{country:'HU'}),[1,6,1]);
  assert.deepEqual(counts(regional,{area:'Near Eastern'}),[36,966,13]);
  assert.deepEqual(counts(regional,{area:'East Asian'}),[8,270,7]);
  assert.deepEqual(counts(regional,{area:'Central European'}),[8,227,5]);
  assert.deepEqual(counts(regional,{area:'Lithuanian'}),[13,191,2]);
  assert.deepEqual(counts(regional,{area:'Baltic'}),[7,198,2]);
  assert.deepEqual(counts(regional,{assigned:true}),[98,2213,29]);
  assert.equal(programs.length,32);
  assert.equal(new Set(programs.map(p=>[p.institution,p.program,p.credential].join('\t'))).size,30);
  assert.equal(regional.filter(c=>c.programs.length).length,44);
  assert.equal(regional.some(c=>c.institution==='Indiana University Bloomington'),false);
  assert.equal(programs.find(p=>p.institution==='Indiana University Bloomington').ids.length,0);
});

test('Translations, dates, changes in status and sample assignments remain distinguishable',()=>{
  const {index}=guide.collection(loadGuide());
  const items=(course,query)=>guide.filterLists([index.get(course)],{query})[0].items;
  const sindbad=items('reg-utaustin-nights-f20','Sindbad');
  assert.deepEqual(sindbad.map(r=>r.locator),['PDF p. 4 · 10/20','PDF p. 5 · 10/22']);
  const [later]=items('reg-utaustin-nights-s23','Sindbad');
  assert.equal(later.author,'Husain Haddawy (trans.)');
  assert.equal(later.portion,'Norton, pp. 303-316, 323-332, 343-49 · Sindbad');
  assert.deepEqual(['f22','f25'].map(t=>items('reg-rochester-psc108-'+t,'Leaning on Legionnaires')[0].status),['required','optional']);
  const [poem]=items('reg-warsaw-ba2hl-1','Metai');
  assert.equal(poem.title,'Pory roku – Metai');
  assert.match(poem.portion,/Ławrynowicz/);
  assert.equal(poem.status,'listed');
  const samples=items('reg-columbia-ukrn2101-f20','Sample plan');
  assert.ok(samples.length && samples.every(r=>r.status==='listed'));
  assert.equal(guide.filterLists([index.get('reg-uf-plt3930-s16'),index.get('reg-warsaw-ba1mbl')],{assigned:true}).length,0);
});

test('A catalog can change elective options and cannot silently confer program status across schools',()=>{
  const data=loadGuide(), {index}=guide.collection(data);
  assert.equal(index.get('reg-fsu-his4930-s11').programs.length,0);
  const years=(id,type)=>index.get(id).programs.filter(p=>p.credential===type).map(p=>p.year).sort();
  assert.deepEqual(years('reg-uf-pol1130-f14','certificate'),['2014–15','2026–27']);
  assert.deepEqual(years('reg-uf-pol2200-f14','certificate'),['2014–15']);
  assert.deepEqual(years('reg-uf-pol2200-f14','minor'),['Spring 2026']);
  assert.deepEqual(years('reg-uf-eus3930-s26','minor'),['Spring 2026']);
  assert.deepEqual(years('reg-uf-eus3930-f25','minor'),[]);
  const captures=loadCaptures();
  data['arts-programs'][0].courses='reg-fsu-his4930-s11';
  assert.throws(()=>verifyRegions(data,captures),/Catalog and list do not match/);
});

test('Regional lists keep dated portions, film discussions and sample schedules distinct',()=>{
  const {entries,index}=guide.collection(loadGuide());
  const match=(area,query)=>guide.filterLists(entries,{area,query}).flatMap(h=>h.items);
  const rain=match('East Asian','Rainy Spell');
  assert.deepEqual(rain.map(r=>r.portion),['part 1, pp. 249–273','part 2, pp. 273–297','']);
  assert.deepEqual(rain.map(r=>r.author),['Yun Hŭng-gil','Yun Hŭng-gil','Yun Hun-gil']);
  assert.equal(match('Central European','Daisies').filter(r=>r.title==='Daisies').length,2);
  assert.deepEqual(match('Near Eastern','Salih Season of Migration').filter(r=>r.portion.startsWith('pp.')).map(r=>r.portion),
    ['pp. 1–60','pp. 61–133','pp. 134–169']);
  const sample=index.get('reg-osu-arabic2701-s17');
  assert.equal(sample.programs.length,2);
  assert.equal(guide.filterLists([sample],{assigned:true}).length,0);
  assert.equal(index.get('reg-emory-nature-arabic').term,'');
  assert.ok(index.get('reg-princeton-turkey').items.every(r=>r.status==='listed'));
});

test('Assignment exports use one record per task, even for a search matching several portions',()=>{
  const data=loadGuide(), {entries}=guide.collection(data);
  const all=guide.filterLists(entries,{work:true});
  assert.equal(all.length,25);
  assert.equal(guide.assignmentTable(all).length,74);
  const filtered=guide.filterLists(entries,{work:true,query:'Rainy Spell',area:'East Asian'});
  const [head,...rows]=guide.assignmentTable(filtered);
  assert.equal(rows.length,5);
  assert.equal(rows.filter(r=>r[0]==='reg-uhm-eall282-s23').length,2);
  for(const row of rows) {
    const c=filtered.find(h=>h.c.id===row[0]).c;
    assert.equal(row[head.indexOf('sha256')],c.sha256);
    assert.equal(row[head.indexOf('source')].split('#')[0],c.source);
  }
  const tasks=data['arts-tasks'], captures=loadCaptures();
  const mutate=change=>verifyRegions({...data,'arts-tasks':[{...tasks[0],...change},...tasks.slice(1)]},captures);
  assert.throws(()=>mutate({course:'missing'}),/Unknown regional assignment/);
  assert.throws(()=>mutate({locator:''}),/Missing assignment locator/);
  assert.throws(()=>mutate({source:tasks.at(-1).source}),/Wrong assignment source/);
  assert.throws(()=>verifyRegions({...data,'arts-tasks':[...tasks,tasks[0]]},captures),/Repeated assignment/);
});

test('Reject incomplete regional provenance and duplicate list classifications',()=>{
  const data=loadGuide(), captures=loadCaptures(), regions=data['arts-regions'];
  const companion=regions.find(r=>r.course==='reg-umass-forlangc111uk-f26');
  assert.ok(companion.companion && companion.caption.includes('Assignment List'));
  const {entries}=guide.collection(data);
  const assignments=entries.flatMap(c=>c.items.filter(r=>r.evidence_url!==c.source));
  assert.equal(assignments.length,60);
  for (const c of entries.filter(c=>c.id.startsWith('reg-umass-forlangc'))) {
    for (const item of c.items) {
      const onPDF=item.locator.includes('Assignment ') && item.locator.includes('PDF');
      assert.equal(item.evidence_url,onPDF?c.region.companion:c.source);
      assert.equal(item.evidence_sha256,onPDF?c.region.companion_sha256:c.sha256);
    }
  }
  assert.ok(assignments.some(r=>r.course==='reg-uw-scand454-a08' && r.status==='optional'));
  assert.throws(()=>verifyRegions(data,captures.filter(c=>c.url!==companion.companion)),/Missing or changed capture/);
  assert.throws(()=>verifyRegions(data,[{...captures[0],id:'0'.repeat(20)},...captures.slice(1)]),/Wrong URL key/);
  assert.throws(()=>verifyRegions({...data,'arts-regions':[...regions,regions[0]]},captures),/duplicate regional list/);
  companion.companion_sha256='0'.repeat(64);
  assert.throws(()=>verifyRegions(data,captures),/Missing or changed capture/);
});

test('Offline cache verification detects missing, truncated and same-length substituted bodies',()=>{
  const directory=mkdtempSync(join(tmpdir(),'regional-'));
  const id='a'.repeat(20), target=join(directory,id);
  const captures=[{id,bytes:'3',sha256:createHash('sha256').update('abc').digest('hex')}];
  try {
    assert.throws(()=>verifyCache(directory,captures),/ENOENT/);
    writeFileSync(target,'abc');
    assert.deepEqual(verifyCache(directory,captures),{documents:1,bytes:3});
    writeFileSync(target,'ab');
    assert.throws(()=>verifyCache(directory,captures),/Length changed/);
    writeFileSync(target,'abd');
    assert.throws(()=>verifyCache(directory,captures),/Digest changed/);
  } finally { rmSync(directory,{recursive:true,force:true}); }
});
