import counts from './snapshot.json' with {type:'json'};
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {data, rows, root} from './intake.mjs';
import {checkProjection} from './build.mjs';
import {isbns, readingISBNs} from './discover-archive.mjs';

checkProjection();
const table = key => rows(data + key + '.tsv');
const books = table('degree-path-readings');
const byId = new Map(books.map(b => [b.id,b]));
const works = table('works');
const read = file => readFileSync(new URL(file, root), 'utf8');

const sourceLines = new Map();
assert.equal(new Set(books.map(row => row.provenance)).size, books.length);
for (const row of books) {
  const [file, line] = row.provenance.split('#L');
  assert.match(file, /^(planning\/2026-12-21-history\/(?:recovery|portals|batch)\/readings\.tsv|planning\/2026-12-18-history\/(?:followup\/)?[a-z]+\/readings\.tsv|planning\/2026-11-28-history-majors\/[a-z0-9/-]+\.tsv|reading-room\/(web\/data\/yale-provenance\.md|source\/history\/miami-calendar\.tsv))$/);
  if (!sourceLines.has(file)) sourceLines.set(file, read(file).split('\n'));
  const source = sourceLines.get(file)[Number(line)-1];
  assert.ok(Number(line) >= 2 && source?.trim(), row.id);
  if (/^planning\/2026-12-(?:18|21)-history\//.test(file)) {
    const fields = source.split('\t');
    assert.equal(row.id, fields[0] + '-r' + line);
    assert.equal(row.title, fields[2]);
    assert.equal(row.source, fields[8]);
  }
  if (file.endsWith('.tsv') && /^(grinnell|fsu|miami)-history-20/.test(row.path)) {
    assert.ok(source.includes(row.source.split('#')[0]), row.provenance);
  }
}

function checkAffiliateLinks(input, tableName) {
  const links = table(tableName);
  assert.deepEqual(links.map(r => r.id), input.map(r => r.id));
  for (const [i, row] of input.entries()) {
    const link = new URL(links[i].url);
    assert.equal(link.origin + link.pathname, 'https://affiliates.abebooks.com/c/349003/77798/2029');
    assert.deepEqual([...link.searchParams.keys()], ['u']);
    const target = new URL(link.searchParams.get('u'));
    assert.equal(target.origin + target.pathname, 'https://www.abebooks.com/servlet/SearchResults');
    const params = target.searchParams;
    if (params.has('isbn')) {
      assert.deepEqual([...params.keys()], ['isbn']);
      const isbn = params.get('isbn');
      assert.ok(isbns(isbn).length && row.isbn.toUpperCase().replace(/[- ]/g, '').includes(isbn), row.id);
    } else {
      assert.equal(params.get('tn'), row.title, row.id);
      assert.ok(!params.has('an') || row.author.includes(params.get('an')), row.id);
    }
  }
}
checkAffiliateLinks(books, 'degree-path-links');
checkAffiliateLinks(works, 'work-links');
const archive = table('degree-path-archive');
assert.equal(new Set(archive.map(a => a.reading)).size, archive.length);
for (const r of archive) {
  assert.match(r.identifier, /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/);
  assert.ok(r.title && readingISBNs(byId.get(r.reading)).includes(r.isbn), r.reading);
  assert.ok(['Access restricted','Access unverified'].includes(r.access), r.reading);
}

const editions = table('phone-works');
const phone = new Map(table('phone-links').map(r => [r.id, r.reader]));
assert.equal(phone.size, table('phone-links').length);
assert.equal(new Set(editions.map(b => b.key)).size, editions.length);
assert.deepEqual(new Set(phone.values()), new Set(editions.map(b => b.id)));
for (const edition of editions) {
  assert.match(edition.id, /^[a-z0-9-]+$/);
  assert.ok(Number.isInteger(+edition.key) && +edition.key > 0 && +edition.key <= 30);
  assert.match(edition.source, /^https:\/\/(www\.gutenberg\.org|standardebooks\.org)\//);
}
for (const key of phone.keys()) assert.ok(byId.has(key) || works.some(w => w.id === key), key);

// Use the actual route, template and TSV parser without a browser, network,
// localStorage or a phone. Test the search and both presentations of every path.
const controls = new Map();
function select(id) {
  if (!controls.has(id)) controls.set(id, {value:'', addEventListener(name, fn) { this[name] = fn; }});
  return controls.get(id);
}
const content = select('#content');
content.querySelector = select;
const web = file => read('reading-room/web/' + file);
const fixture = {
  window: {addEventListener() {}}, document: {querySelector: select, addEventListener() {}},
  fetch: async name => ({ok:true, text:async () => web(name)})
};
const helpers = web('app.js').split("document.addEventListener('input'")[0];
const ui = runInNewContext([helpers, web('book-access.js'), web('degree-paths.js'),
  '({degreePathUI, bookAccess, corpus})'].join('\n'), fixture);
ui.corpus.works = works;
ui.bookAccess.register(Object.fromEntries(['phone-links','phone-works','work-links'].map(k => [k,table(k)])));
const show = async (path, view) => {
  await ui.degreePathUI.show(path, view, 0);
  return content.innerHTML;
};
const home = await show();
assert.equal(home.match(/class="compare-card"/g)?.length, counts.directory.schools);
select('#find-reading').value = 'Common Sense';
select('#find-reading').input();
const results = select('#found-readings');
assert.match(results.innerHTML, /Thomas Paine/);
assert.match(results.innerHTML, /READ paine/);
select('#find-reading').value = '';
select('#phone-only').checked = true;
select('#phone-only').change();
const available = books.filter(b => ui.bookAccess.edition(b)).length;
assert.equal(results.innerHTML.match(/href="sms:/g)?.length, available);
assert.equal(available, counts.phone);
assert.doesNotMatch(results.innerHTML, /A Domestic Drama in Six Acts/);
assert.doesNotMatch(ui.bookAccess.render({id:'unknown',title:'Common Sense <script>'}), /sms:|<script>/);
for (const b of works) {
  const html = ui.bookAccess.render(b);
  assert.match(html, /Search Archive.org/);
  assert.match(html, /Search AbeBooks \(affiliate\)/);
}
for (const path of table('degree-paths')) {
  const list = books.filter(b => b.path === path.id);
  for (const mode of ['', 'readings']) {
    const html = await show(path.id, mode);
    const actual = [...html.matchAll(/data-assignment-id="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(actual.sort(), list.map(b => b.id).sort(), path.id);
    assert.equal(html.match(/Search Archive.org/g)?.length, list.length);
    assert.equal(html.match(/Search AbeBooks \(affiliate\)/g)?.length, list.length);
    assert.doesNotMatch(html, /undefined|· 0 credits/);
    if (path.id.startsWith('mit-history-2025')) assert.match(html, /132 units/);
    if (path.id.startsWith('yale-history-global')) assert.match(html, /12 credits/);
  }
}
console.log(books.length + ' source rows, ' + archive.length + ' ISBN matches, ' +
  (books.length + works.length) + ' affiliate searches, ' + available + ' history records with phone editions.');

assert.match(home, /href="#degree-path\/coverage"/);
const audit = await show('coverage');
assert.match(audit,/School coverage/);
const counter = select('#coverage-count');
const displayed = select('#coverage-rows');
assert.equal(counter.textContent,'Showing 30 of 1252 schools');
select('#coverage-more').click();
assert.equal(counter.textContent,'Showing 60 of 1252 schools');
function filter(key,value) {
  const control = select('#coverage-' + key);
  control.value = value;
  control[key === 'name' ? 'input' : 'change']();
}
filter('frame','positive_us');
assert.equal(counter.textContent,'Showing 30 of 1199 schools');
filter('rule','known');
assert.equal(counter.textContent,'Showing 30 of 286 schools');
filter('filter','assigned');
assert.equal(counter.textContent,'Showing 30 of '+counts.national.both+' schools');
filter('filter','matched');
assert.equal(counter.textContent,'Showing 30 of '+counts.national.matched+' schools');
filter('name','164988');
assert.match(displayed.innerHTML,/CAS HI 200/);
filter('rule','gap');
assert.match(counter.textContent,/No schools/);
filter('name','');
filter('rule','');
filter('frame','reported');
filter('filter','leads');
assert.equal(counter.textContent,'Showing 30 of '+counts.leads+' schools');
assert.doesNotMatch(displayed.innerHTML, /reading records|undefined/);
filter('filter','open');
assert.equal(counter.textContent,'Showing 30 of '+counts.unreached+' schools');
filter('filter','books');
filter('state','MI');
assert.match(displayed.innerHTML,/University of Michigan-Ann Arbor/);
filter('state','');
filter('name','Mississippi Valley State');
assert.match(counter.textContent,/No schools/);
filter('frame','all');
assert.match(displayed.innerHTML,/mvsu-history-2017-2019/);
assert.match(displayed.innerHTML,/No History row/);
filter('name','Colorado State University Fort Collins');
assert.match(displayed.innerHTML,/colostate-history-samples/);
const denver = await show('cudenver-history-samples');
assert.match(denver,/Humanities Core/);
assert.doesNotMatch(denver,/Required course number/);
assert.match(await show('tlu-history-samples'),/Major and general education/);
assert.match(await show('kent-stark-history-samples'),/Required course number/);
const csu = await show('colostate-history-samples');
assert.match(csu,/Required textbook/);
assert.match(csu,/Reference textbook/);
assert.match(csu,/history\/west\/readings.tsv#L/);
console.log('National directory filters, pagination and campus links passed.');

const compare = await show('compare','utc-2100~utc-4020');
assert.match(compare,/Compare History courses/);
assert.match(select('#books-left').innerHTML,/Preface and chapters 1–7/);
assert.match(select('#books-right').innerHTML,/Selected sections of chapters 1–6/);
assert.match(select('#books-right').innerHTML,/Same title in both/);
assert.doesNotMatch(select('#section-left').innerHTML,/utc-world-gap/);
select('#school-right').value='University of Puerto Rico at Mayagüez';
select('#school-right').change();
assert.match(select('#section-right').innerHTML,/uprm-3241-d-2017/);
select('#section-right').value='uprm-3242-d-2017';
select('#section-right').change();
assert.match(select('#books-right').innerHTML,/uprm-3242-d-2017-r/);
assert.doesNotMatch(select('#books-left').innerHTML,/Same title in both/);
assert.match(await show('uam-history-2023'),/33 credits/);
assert.match(await show('utc-history-2016'),/Choose a different World course/);
console.log('Course comparison, shared titles and historical degree examples passed.');
