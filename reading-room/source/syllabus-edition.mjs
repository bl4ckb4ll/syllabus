import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import guide from '../web/syllabi.js';

const read = name => readFileSync(new URL('../web/' + name, import.meta.url));
const text = name => read(name).toString('utf8');
function table(name) {
  const [header,...lines] = text('data/' + name + '.tsv').replace(/[\r\n]+$/,'').split(/\r?\n/);
  const keys = header.split('\t');
  return lines.map((line,i) => {
    const values = line.split('\t');
    assert.equal(values.length,keys.length, name+' line '+(i+2));
    return Object.fromEntries(keys.map((key,j) => [key,values[j]]));
  });
}
export function loadGuide() {
  return Object.fromEntries(['syllabi','syllabus-topics','syllabus-paths',...guide.listNames].map(name=>[name,table(name)]));
}
export function verifyLists(data) {
  const lists=data['arts-courses'], readings=data['arts-readings'];
  const courses=new Set(), documents=new Map(), unique=new Set(), labels=new Set();
  const readers=new Set(data['phone-works'].map(b=>b.id));
  const seenBooks=new Set(), links=new Set();
  for (const c of lists) {
    assert.match(c.id,/^[a-z0-9-]+$/);
    assert(!courses.has(c.id),'Duplicate list '+c.id);
    courses.add(c.id);
    for (const key of ['institution','subject','title','kind','scope']) assert(c[key].trim(),c.id+' missing '+key);
    const url=new URL(c.source);
    assert.equal(url.protocol,'https:','Source must use HTTPS');
    url.hash='';
    assert.match(c.sha256,/^[0-9a-f]{64}$/,'Missing source digest '+c.id);
    if (documents.has(url.href)) assert.equal(documents.get(url.href),c.sha256,'Conflicting digests');
    documents.set(url.href,c.sha256);
    const identity=[c.institution,c.term,c.code,c.title,c.instructor].join('\t');
    assert(!labels.has(identity),'Indistinguishable lists '+identity);
    labels.add(identity);
  }
  const pending=new Set(courses);
  const programs=new Set(lists.filter(c=>c.kind==='program list').map(c=>c.id));
  for (const r of readings) {
    assert(courses.has(r.course),'Unknown list '+r.course);
    pending.delete(r.course);
    assert(['required','scheduled','listed','optional'].includes(r.status),'Unknown status');
    if (programs.has(r.course)) assert(['listed','optional'].includes(r.status),'Program list used as assignment');
    assert(r.title.trim() && r.locator.trim(),'Missing title or locator');
    const key=[r.course,r.author,r.title,r.portion,r.locator].join('\t');
    assert(!unique.has(key),'Duplicate reading '+key);
    unique.add(key);
    seenBooks.add(r.author+'\t'+r.title);
  }
  assert.equal(pending.size,0,'Empty reading list');
  for (const p of data['arts-phone']) {
    const book=p.author+'\t'+p.title;
    assert(readers.has(p.reader) && seenBooks.has(book) && !links.has(book),'Check reader link '+book);
    links.add(book);
  }
  const {index}=guide.collection(data);
  for (const [,,,left,right,query] of guide.examples) {
    assert(left!==right && index.has(left) && index.has(right),'Missing example');
    assert.equal(guide.filterLists([index.get(left),index.get(right)],{query}).length,2,'Example needs two matches');
  }
}

export function verifyGuide(data) {
  const rows=data.syllabi, topics=data['syllabus-topics'], paths=data['syllabus-paths'];
  const ids = new Map(rows.map(r=>[r.id,r]));
  assert.equal(ids.size,rows.length,'Duplicate course');
  assert.equal(new Set(rows.map(r=>r.syllabus_url)).size,rows.length,'Check duplicate syllabus');
  assert.equal(new Set(topics.map(t=>t.id)).size,topics.length,'Duplicate subject');
  for (const row of [...rows,...topics]) {
    assert.match(row.id,/^[a-z0-9-]+$/);
    for (const [key,value] of Object.entries(row)) {
      if (!['extra_url','extra_label'].includes(key)) assert.ok(value.trim(),row.id+' missing '+key);
      if (key.endsWith('url') && value) assert.equal(new URL(value).protocol,'https:',row.id+' '+key);
    }
  }
  for (const row of rows) {
    assert.ok(topics.some(t=>t.id===row.topic),'Unknown topic '+row.topic);
    assert.ok(['syllabus','summary','proposal'].includes(row.kind));
    assert.equal(Boolean(row.extra_url),Boolean(row.extra_label));
    assert.ok(row.syllabus_url !== row.role_url,'Program source used as syllabus');
  }
  for (const topic of topics) {
    assert.notEqual(topic.left,topic.right,'Duplicate comparison');
    for (const id of [topic.left,topic.right]) assert.equal(ids.get(id)?.topic,topic.id,'Wrong comparison '+id);
  }
  const pathIds = new Set();
  for (const [key,program] of [['humanities','Humanities'],['social_sciences','Social sciences']]) {
    const slots = paths.flatMap(stage=>stage[key].split(' ').filter(Boolean));
    assert.equal(slots.length,10,program);
    for (const id of slots) {
      assert.ok(!pathIds.has(id),'Repeated degree slot '+id);
      pathIds.add(id);
      if (id==='ssc-301') {
        assert.ok(!ids.has(id) && key==='social_sciences','Revisit the catalog-only gap');
        continue;
      }
      const course=ids.get(id);
      assert.equal(course?.program,program,'Wrong degree slot '+id);
      assert.equal(course.topic,'degree');
      assert.equal(course.term,'Fall 2026');
      assert.equal(course.institution,'UNC Greensboro');
    }
  }
  assert.ok(pathIds.has('ssc-301'));
  assert.ok(rows.every(r=>r.topic!=='degree' || pathIds.has(r.id)));
  verifyLists(data);
  const page = guide.portableGuide(data);
  for (const row of rows) assert.equal(page.split('id="course-'+row.id+'"').length,2,row.id);
  return page;
}

// The file opens locally, with no application server. Without scripting, the
// entire guide and its source links remain in the document in reading order.
export function edition(data) {
  const articles = verifyGuide(data);
  const assets = ['instrument','dmsans'];
  const licenses = assets.map(name=>text('assets/'+name+'-license.txt')).join('\n');
  const styles = text('style.css').replace(/assets\/(instrument|dmsans)\.ttf/g,
    path=>'data:font/ttf;base64,'+read(path).toString('base64'));
  const embedded = JSON.stringify(data).replaceAll('<','\\u003c');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Liberal arts syllabi · Blackball</title>
<style>/* ${licenses} */
${styles}
${text('syllabi.css')}
</style></head><body>
<a class="skip" href="#content">Skip to content</a>
<header class="masthead" id="syllabi"><div class="wrap mast-inner">
<a class="brand" href="#syllabi"><span class="brandmark"></span><b>Blackball</b></a>
<span class="brand-section">Reading room</span>
</div></header>
<main id="content" tabindex="-1" class="wrap"><noscript>${articles}</noscript></main>
<footer class="wrap footer">Blackball · 23 December 2026
<a href="https://github.com/bl4ckb4ll/syllabus">Syllabus project ↗</a></footer>
<script>
${text('syllabi.js')}
const content=document.querySelector('#content'), edition=${embedded};
let routeToken=0;
function render(){
  if (location.hash === '#content' && routeToken) return;
  const [,page,left,right]=location.hash.slice(1).split('/');
  syllabusGuide.show(page,left,right,++routeToken,edition);
  window.scrollTo(0,0);
  if (routeToken>1) content.focus({preventScroll:true});
}
window.addEventListener('hashchange',render);
render();
</script></body></html>`;
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const target=process.argv[2];
  if (!target?.endsWith('.html')) throw Error('Supply an output .html filename');
  writeFileSync(target,edition(loadGuide()),{flag:'wx'});
}
