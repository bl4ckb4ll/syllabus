import counts from '../history/snapshot.json' with {type:'json'};
// CI uses no network, browser package or service. Test the bytes about to be uploaded.
import assert from 'node:assert/strict';
import {lstatSync, readdirSync, readFileSync, realpathSync} from 'node:fs';
import {join} from 'node:path';
import {createContext,runInContext} from 'node:vm';
import {build} from './build.mjs';

const directory = process.argv[2];
assert.ok(lstatSync(directory).isDirectory());
assert.deepEqual(readdirSync(directory),['index.html'],'Unexpected deployment files');
const file = join(realpathSync(directory),'index.html');
assert.ok(lstatSync(file).isFile() && lstatSync(file).nlink === 1,'Expected one regular file');
const html = readFileSync(file,'utf8');
assert.ok(html === build(),'Output changed or rebuild differs');
assert.equal(html.match(/<script[ >]/gi)?.length,3);
assert.doesNotMatch(html,/<(?:iframe|object|embed|base)\b|<script[^>]*\bsrc=|<link[^>]*href="(?!data:)/i);
const read = name => readFileSync(new URL('../../web/data/'+name+'.tsv',import.meta.url),'utf8');
const data = html.match(/id="catalog">([^<]+)<\/script>/)[1];
const tables = JSON.parse(data);
const publicTables = ['degree-paths','degree-path-courses','degree-path-readings','degree-path-gaps',
  'degree-path-copies','degree-path-links','degree-path-archive','history-coverage','history-index','history-majors','history-matches',
  'phone-links','phone-works',
  'essay-courses','essay-assignments','essay-readings','essay-questions','first-questions',
  'arts-courses','arts-readings','arts-regions','philosophy-courses','philosophy-readings',
  'philosophy-linked','prompt-courses','prompts','prompt-documents','prompt-schedule',
  'syllabi','prompt-pairs','courses','works','assignments'];
assert.deepEqual(Object.keys(tables).sort(), publicTables.sort());
for (const name of publicTables) assert.ok(tables[name]===read(name),name);
const licenses = JSON.parse(html.match(/id="font-licenses">([^<]+)<\/script>/)[1]);
assert.equal(licenses.length,2);
for (const license of licenses) assert.match(license,/SIL OPEN FONT LICENSE Version 1.1/i);

// Exercise the actual embedded renderer, including both views for each program.
const controls = new Map();
function select(selector) {
  if (/^[.#]tc-/.test(selector)) return null; // Interactive controls use the browser check.
  if (!controls.has(selector)) controls.set(selector,{
    value:'', textContent:selector==='#catalog'?data:'', innerHTML:'',
    addEventListener(){},querySelector:select,focus(){}
  });
  return controls.get(selector);
}
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const context = createContext({
  document:{querySelector:select,querySelectorAll:()=>[]},
  window:{addEventListener(){},scrollTo(){}},location:{hash:'#degree-path',protocol:'file:'}
});
await runInContext(script,context);
const ui = runInContext('({degreePathUI,fetchTable,bookAccess,routeToken})',context);
const content = select('#content');
const table = name => ui.fetchTable(name)[1];
const paths = table('degree-paths');
const readings = table('degree-path-readings');
const affiliates = new Map(table('degree-path-links').map(r=>[r.id,r.url]));
const copies = new Set(table('degree-path-copies').filter(r=>/^https:\/\/archive.org\/details\//.test(r.url)).map(r=>r.reading));
const scans = new Map(table('degree-path-archive').map(r=>[r.reading,r.identifier]));
const urls = new Set();
let phone = 0;
for (const r of readings) {
  const rendered = ui.bookAccess.render(r);
  const search = new URL(rendered.match(/href="(https:\/\/archive.org\/search[^"]+)"/)[1]);
  const title = r.title.replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  assert.equal(search.searchParams.get('query'),'title:('+title+') AND mediatype:texts',r.id);
  assert.ok(rendered.includes('href="'+affiliates.get(r.id)+'" target="_blank" rel="sponsored noopener noreferrer"'),r.id);
  if (scans.has(r.id)) assert.ok(rendered.includes('href="https://archive.org/details/'+scans.get(r.id)+'"'),r.id);
  const edition = ui.bookAccess.edition(r);
  if (edition) phone++;
  const draft = rendered.match(/href="(sms:[^"]+)"/)?.[1];
  assert.equal(draft,edition?'sms:?body=READ%20'+edition.id:undefined,r.id);
  assert.equal(new URL(r.source).protocol,'https:');
  urls.add(r.source);
}
assert.equal(readings.length,counts.directory.counts[1]);
assert.equal(new Set(paths.map(p=>p.school)).size,counts.directory.schools);
assert.equal(phone,counts.phone);
assert.equal(new Set([...copies,...scans.keys()]).size,counts.archive);
const files = new Set();
for (const path of paths) {
  const records = readings.filter(r=>r.path===path.id);
  for (const view of ['', 'readings']) {
    await ui.degreePathUI.show(path.id,view,ui.routeToken);
    const result = content.innerHTML;
    assert.doesNotMatch(result,/href="#(?:book|read|short|open|log)(?:\/|")|href="#"|undefined/);
    const ids = Array.from(result.matchAll(/data-assignment-id="([^"]+)"/g),m=>m[1]);
    assert.deepEqual(ids.sort(),Array.from(records,r=>r.id).sort(),path.id);
    const evidence = new Map(Array.from(result.matchAll(/data-assignment-id="([^"]+)"[\s\S]*?href="https:\/\/github.com\/bl4ckb4ll\/syllabus\/blob\/[0-9a-f]{40}\/([^"]+)"/g),m=>[m[1],m[2]]));
    for (const r of records) {
      assert.ok(result.includes('href="'+r.source.replaceAll('&','&amp;').replaceAll("'",'&#39;')+'"'),r.id);
      assert.equal(evidence.get(r.id),r.provenance,r.id);
      files.add(r.provenance.split('#')[0]);
    }
  }
}
console.log('PASS one-file reproducibility, '+paths.length+' paths in both views, '+readings.length+
  ' records, '+files.size+' evidence files, '+urls.size+' source URLs, Archive and affiliate links, '+phone+' SMS drafts.');

// Test the inlined offering, question, calendar and comparison code as shipped.
const classroom = runInContext('classroom',context);
for (const [page,id,other,needle] of [
  ['try','','','Cut the bagel'],
  ['try','oberlin-metaphysics-2009-second-2','','Do you think that holes exist?'],
  ['course','smith-borders-2023','','Essay 2 · 9 topics'],
  ['pair','reed-hum-2025-one-1','reed-hum-2026-one-1','inspect Uruk'],
  ['pair','prompt-american-exam-2023','prompt-american-exam-2026','not receive credit']
]) {
  await classroom.show(page,id,other,ui.routeToken);
  assert.ok(content.innerHTML.includes(needle),needle);
  assert.doesNotMatch(content.innerHTML,/\bundefined\b/);
}
for (const s of table('first-questions')) {
  await classroom.show('try',s.id,'',ui.routeToken);
  assert.ok(content.innerHTML.includes('data-task="'+s.id+'"'),s.id);
}
console.log('PASS featured classes, same-term assignments and comparisons in the shipped HTML.');
