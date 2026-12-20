import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readingISBNs} from '../history/discover-archive.mjs';

function table(name) {
  const path = new URL('../../web/data/'+name+'.tsv', import.meta.url);
  const [header,...lines] = readFileSync(path,'utf8').replace(/\n+$/,'').split('\n');
  const keys = header.split('\t');
  return lines.map(line=>{
    const cells = line.split('\t');
    assert.equal(keys.length,cells.length, name);
    return Object.fromEntries(keys.map((k,i)=>[k,cells[i]]));
  });
}
const read = name=>table('philosophy-'+name);
function index(records, key='id') {
  const map = new Map(records.map(r=>[r[key],r]));
  assert.equal(map.size,records.length);
  return map;
}
const courses = index(read('courses'));
const sources = index([...courses.values(),...read('linked')]);
const works = index(read('readings'));

test('course assignments have a specific source and survive the school rollup',()=>{
  const schools = index(read('coverage'),'school');
  assert.equal(schools.size,167);
  assert.equal(courses.size,349);
  const totals = new Map([...schools.keys()].map(k=>[k,{docs:new Set(),n:0}]));
  for (const r of works.values()) {
    const c = courses.get(r.course), src = sources.get(r.source);
    assert.equal(src.document || src.id,c.id);
    assert.match(src.sha256,/^[a-f0-9]{64}$/);
    assert.match(src.url,/^https?:\/\//);
    assert.match(r.locator,/^(PDF p\. \d+, (layout|text)|HTML) line \d+/);
    assert.ok(r.title && ['scheduled','required','listed','optional','bibliography'].includes(r.status));
    if (c.kind!=='offering'||!['required','scheduled'].includes(r.status)) continue;
    assert.ok(c.term);
    const total = totals.get(c.school);
    total.docs.add(c.id);
    total.n++;
  }
  for (const [school,s] of schools) {
    const {docs,n} = totals.get(school);
    assert.equal(docs.size,Number(s.assigned_documents),school);
    assert.equal(n,Number(s.assignments),school);
    assert.equal(docs.size+Number(s.unresolved),Number(s.selected));
  }
});
test('every code link resolves to a single same-school rule, including dual uses',()=>{
  const rules = read('programs');
  const matches = read('matches');
  for(const m of matches) {
    const c = courses.get(m.document);
    assert.ok(['offering','undated'].includes(c.kind));
    assert.equal(rules.filter(r=>r.school===c.school && r.source_url===m.source_url &&
      r.rule===m.rule && r.codes.split(', ').includes(m.code)).length,1,m.document);
  }
  const both = matches.filter(m=>m.code==='PHIL 1301' && m.source_url.includes('utdallas'));
  assert.ok(both.some(m=>m.rule==='choose-one' && both.some(n=>n.document===m.document && n.rule==='general-education')));
});
test('same course, different edition and role',()=>{
  function crito(term) {
    return [...works.values()].find(r=>courses.get(r.course).code==='24.01' &&
      courses.get(r.course).term===term && r.title==='Crito');
  }
  assert.equal(crito('Spring 2016').status,'optional');
  assert.match(crito('Spring 2016').edition,/Grube/);
  assert.equal(crito('Fall 2025').status,'required');
  assert.match(crito('Fall 2025').edition,/Jowett/);
});
test('every affiliate link decodes to the intended reading',()=>{
  const links = index(read('links'));
  assert.equal(links.size,works.size);
  for (const row of works.values()) {
    const link = new URL(links.get(row.id).url);
    assert.equal(link.origin+link.pathname,'https://affiliates.abebooks.com/c/349003/77798/2029');
    assert.deepEqual([...link.searchParams.keys()],['u']);
    const target = new URL(link.searchParams.get('u'));
    assert.equal(target.origin+target.pathname,'https://www.abebooks.com/servlet/SearchResults');
    const params = target.searchParams;
    if (params.has('isbn')) assert.ok(readingISBNs(row).includes(params.get('isbn')),row.id);
    else {
      assert.equal(params.get('tn'),row.title,row.id);
      assert.ok(!params.has('an') || row.author.includes(params.get('an')),row.id);
    }
  }
});
test('Archive and reader routes are reviewed subsets',()=>{
  const catalog = index(table('phone-works'));
  const phones = index(read('phone'));
  for(const [id,r] of phones) {
    const w = works.get(id);
    assert.ok(w && catalog.has(r.reader));
    if (r.reader==='apology') assert.equal(w.author,'Plato');
    assert.doesNotMatch(w.title,/Letter to Herodotus|Poem of Force|Philosophical Odyssey/);
  }
  const accepted = index(read('archive'),'reading');
  const audit = readFileSync(new URL('archive-review.tsv',import.meta.url),'utf8').split('\n');
  const verified = new Set(audit.filter(s=>s.split('\t')[3]==='linked').map(s=>s.split('\t').slice(0,3).join('\t')));
  for(const [id,r] of accepted) {
    assert.ok(verified.has([id,r.isbn,r.identifier].join('\t')),id);
    assert.ok(readingISBNs(works.get(id)).includes(r.isbn),id);
    assert.equal(r.access,'Access restricted');
  }
});
