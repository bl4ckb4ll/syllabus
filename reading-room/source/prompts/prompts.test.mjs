import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

const web = name => readFileSync(new URL('../../web/'+name,import.meta.url),'utf8');
const source = name => readFileSync(new URL(name,import.meta.url),'utf8');
function table(text) {
  const [header,...lines] = text.replace(/\r\n/g,'\n').replace(/\n+$/,'').split('\n');
  const keys = header.split('\t');
  return lines.map((line,index) => {
    const fields = line.split('\t');
    assert.equal(fields.length,keys.length,'columns on line '+(index+2));
    return Object.fromEntries(keys.map((key,i)=>[key,fields[i]]));
  });
}
const data = name => table(web('data/'+name+'.tsv'));
const rows = data('prompts'), courses = data('prompt-courses'), dates = data('prompt-schedule');
const get = id => rows.find(r=>r.id===id);
const unique = keys => assert.equal(new Set(keys).size,keys.length);
const secure = url => assert.equal(new URL(url).protocol,'https:');

test('each passage identifies a distinct source location and a course',()=>{
  unique(courses.map(c=>c.id));
  unique(rows.map(r=>r.id));
  unique(rows.map(r=>[r.course,r.source,r.locator].join('\t')));
  for (const c of courses) {
    assert.ok(c.school && c.title && rows.some(r=>r.course===c.id));
    assert.match(c.id,/^[a-z0-9-]+$/);
    secure(c.context);
  }
  for (const r of rows) {
    assert.match(r.id,/^[a-z0-9-]+$/);
    assert.notEqual(r.id,'course');
    assert.ok(courses.some(c=>c.id===r.course),r.course);
    assert.ok(r.assignment && r.subject && r.kind && r.locator,r.id);
    assert.equal(Boolean(r.wording.trim()),r.extent!=='description',r.id);
    assert.equal(r.extent==='criterion',r.kind==='Grading criteria',r.id);
    assert.ok(['item','excerpt','instruction','reference','criterion','description','objective'].includes(r.extent),r.id);
    secure(r.source);
  }
  assert.equal(get('industry-guide').kind,'Study guide');
  assert.equal(courses.find(c=>c.id===get('deanza-first').course).term,'');
  assert.equal(get('mill-paper').wording,get('mill-paper-coercion').wording);
  assert.notEqual(get('mill-paper').locator,get('mill-paper-coercion').locator);
});

test('course identity and assigned texts survive the join',()=>{
  const guide=data('syllabi').map(g=>({...g,school:g.institution,instructor:g.teacher}));
  const catalogs = {guide,philosophy:data('philosophy-courses'),shelf:data('courses')};
  const books = data('assignments'), philosophy = data('philosophy-readings');
  for (const c of courses.filter(c=>c.collection)) {
    const original = catalogs[c.collection].find(o=>o.id===c.id);
    if (c.collection==='guide') assert.equal(c.context,original.syllabus_url,c.id);
    for (const key of ['school','code','title','instructor','term']) assert.equal(c[key],original[key],c.id);
  }
  for (const r of rows.filter(r=>r.work)) {
    assert.ok(books.some(b=>b.course===r.course && b.work===r.work) ||
      philosophy.some(p=>p.course===r.course && p.id===r.work),r.id);
  }
  unique(dates.map(d=>d.prompt));
  const pins = table(source('versions.tsv'));
  unique(pins.map(p=>p.snapshot));
  for (const p of pins) {
    assert.ok(courses.some(c=>c.id===p.course));
    assert.match(p.snapshot,/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[a-f0-9]{40}\//);
    assert.match(p.git_blob,/^[a-f0-9]{40}$/);
    assert.match(p.sha256,/^[a-f0-9]{64}$/);
  }
  for (const d of dates) {
    assert.ok(get(d.prompt) && d.reading_or_topic && d.scheduled && d.due);
    for (const url of [d.schedule_source,d.deadline_source]) {
      secure(url);
      if (new URL(url).hostname==='github.com') {
        assert.ok(pins.some(p=>p.snapshot===url.split('#')[0] && p.course===get(d.prompt).course),d.prompt);
      }
    }
  }
});

test('ten distinct Logic I sheets, without solution files or invented textbook problems',()=>{
  const logic = rows.filter(r=>r.course===get('logic-3').course);
  assert.equal(new Set(logic.map(r=>r.source)).size,10);
  for (let i=1;i<=10;i++) {
    const sheet = get('logic-'+i);
    assert.ok(sheet.source.endsWith('_hw'+String(i).padStart(2,'0')+'.pdf'));
    assert.equal(sheet.extent==='reference',[2,4,8].includes(i));
  }
});

// Exercise the shipped parser, filters and templates, following the History check.
function setup() {
  const controls = new Map();
  function control(name) {
    if (!controls.has(name)) controls.set(name,{value:'',addEventListener(type,fn){this[type]=fn;}});
    return controls.get(name);
  }
  const content = control('#content');
  content.querySelector = control;
  control('.subhead').insertAdjacentHTML = (_,html)=>{content.innerHTML+=html;};
  const fixture = {
    document:{querySelector:control,getElementById:id=>control('#'+id),addEventListener(){}},
    window:{addEventListener(){}}, fetch:async name=>({ok:true,text:async()=>web(name)})
  };
  const helpers = web('app.js').split("document.addEventListener('input'")[0];
  const {promptUI,corpus} = runInNewContext([helpers,web('prompts.js'),'({promptUI,corpus})'].join('\n'),fixture);
  corpus.works=data('works');
  return {ui:promptUI,content,control};
}

test('compare real passages, distinguishing punctuation, repetition and HTML characters',async()=>{
  const {ui,content} = setup();
  await ui.show('mill-quiz','mill-paper',0);
  assert.match(content.innerHTML,/<mark>Reconstruct<\/mark>/);
  assert.match(content.innerHTML,/Mill’s argument for this claim/);
  assert.ok(content.innerHTML.includes(get('mill-quiz').source));
  assert.match(content.innerHTML,/#prompts\/mill-paper\/mill-quiz/);
  await ui.show('mill-paper','mill-paper-coercion',0);
  assert.match(content.innerHTML,/Identical wording/);
  assert.doesNotMatch(content.innerHTML,/<mark>/);
  const [a,b] = ui.highlight('A A?','A a!');
  assert.equal(a,'A <mark>A</mark><mark>?</mark>');
  assert.equal(b,'A <mark>a</mark><mark>!</mark>');
  assert.doesNotMatch(ui.highlight('<b>','<b>&')[1],/<b>|&(?!amp;|lt;|gt;)/);
  assert.equal(ui.highlight('A  B','A B')[0],'A  B');
  for (const r of rows) {
    const original = ui.highlight(r.wording,get('mill-paper').wording)[0].replace(/<\/?mark>/g,'')
      .replaceAll('&#39;',"'").replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
    assert.equal(original,r.wording,r.id);
  }
});

test('search, cross-course selection, reading links, unknown and stale routes',async()=>{
  const {ui,control,content} = setup();
  await ui.show('','',0);
  const list = control('.prompt-list');
  assert.equal(list.innerHTML.match(/<article/g).length,12);
  for(let i=0;i<rows.length/24;i++) control('#prompt-more').click();
  assert.equal(list.innerHTML.match(/<blockquote/g).length,rows.filter(r=>r.wording).length);
  assert.equal(list.innerHTML.match(/<article/g).length,rows.length);
  assert.match(list.innerHTML,/#book\/iliad\/mit21l001/);
  assert.ok(list.innerHTML.includes('#philosophy/'+get('watson').course));
  assert.match(list.innerHTML,/Term unknown/);
  assert.match(list.innerHTML,/Week 11, option 1/);
  const search = control('#prompt-query');
  search.value = 'Ramirez original'; search.input();
  assert.match(list.innerHTML,/De Anza/);
  assert.doesNotMatch(list.innerHTML,/Buffalo/);
  search.value=''; search.input();
  await ui.show('princeton-truth','',0);
  const school = control('#prompt-school'), kind = control('#prompt-kind');
  school.value = 'Massachusetts Institute of Technology'; school.change();
  kind.value = 'Problem set'; kind.change();
  assert.match(list.innerHTML,/#prompts\/princeton-truth\/logic-3"/);
  assert.doesNotMatch(list.innerHTML,/Princeton University|Paper 1/);
  search.value='no-such-wording'; search.input();
  assert.equal(list.innerHTML,'');
  assert.match(control('.prompt-count').textContent,/No matching/);
  search.value=school.value=kind.value='';
  await ui.offer('mit21l001',0);
  assert.match(content.innerHTML,/#prompts\/course\/mit21l001/);
  await ui.show('course','mit21l001',0);
  assert.match(list.innerHTML,/Agamemnon/);
  assert.doesNotMatch(list.innerHTML,/Nozick/);
  await ui.show('unknown','logic-3',0);
  assert.match(content.innerHTML,/two different entries/);
  await ui.show('mill-paper','mill-paper',0);
  assert.match(content.innerHTML,/two different entries/);
  await ui.show('mill-paper','mill-quiz',8);
  assert.match(content.innerHTML,/Opening prompts/);
});

import {verify,verifyLedger,verifyViews} from './evidence.mjs';
import {edition} from './edition.mjs';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('all guides and new passages have a bound document, including the inaccessible sheets',()=>{
  const {docs}=verify();
  const guides=data('syllabi');
  assert.equal(guides.length,41);
  assert.ok(courses.every(c=>c.level && c.level_note && c.discipline && c.level_source.startsWith('https://')));
  for(const c of courses.filter(c=>c.collection==='guide')){
    const guide=guides.find(g=>g.id===c.id);
    assert.equal(guide.kind,'syllabus');
    for(const r of rows.filter(r=>r.course===c.id)) {
      assert.notEqual(r.wording,guide.question);
      assert.notEqual(r.wording,guide.example);
    }
  }
  for(const id of ['rutgers-response','florida-homestead','tamusa-dialogue','dallas-exams']){
    assert.equal(get(id).wording,'');
    assert.equal(get(id).extent,'description');
  }
  assert.equal(get('lamar-song').extent,'objective');
  assert.equal(get('mit-socrates').kind,'Study guide');
  assert.equal(get('yale-essays').kind,'Study guide');
  assert.equal(get('yale-insurance').kind,'Exam');
  assert.equal(get('mit-savings-credit').document,get('mit-savings-tax').document);
  assert.notEqual(get('american-exam-2023').document,get('american-exam-2026').document);
  const check=(ds,rs)=>verifyLedger(ds,rs,guides,dates);
  assert.throws(()=>check(docs.slice(1),rows));
  assert.throws(()=>check(docs,[...rows,{...get('florida-homestead'),wording:'A made-up question'}]));
  assert.throws(()=>check(docs,[...rows,{...get('mit-savings-tax'),document:get('lamar-song').document}]));
  assert.throws(()=>check(docs.map(d=>d.status==='HTTP 403'?{...d,sha256:'0'.repeat(64)}:d),rows));
  const pins=table(source('versions.tsv'));
  for(const d of docs.filter(d=>d.status==='Git snapshot')) {
    assert.ok(pins.some(p=>p.snapshot===d.url && p.sha256===d.sha256));
  }
});

test('text replay fails on changes, wrong page and missing wording',()=>{
  const folder=mkdtempSync(join(tmpdir(),'assignment-views-'));
  try{
    const id='a'.repeat(20), sample='Header\fLong-\nhand “proof”';
    const docs=[{id,format:'PDF',text_sha256:createHash('sha256').update(sample).digest('hex')}];
    const record={document:id,locator:'p. 2, question 1',wording:'Longhand "proof"'};
    const check=changes=>verifyViews(folder,docs,[{...record,...changes}]);
    writeFileSync(join(folder,id),sample);
    assert.equal(check(),1);
    assert.throws(()=>check({wording:'invented'}),/Missing passage/);
    assert.throws(()=>check({locator:'p. 1'}),/Missing passage/);
    writeFileSync(join(folder,id),sample.replace('proof','pr00f'));
    assert.throws(()=>check(),/Changed text view/);
  }finally{rmSync(folder,{recursive:true});}
});

test('filtering and exports preserve distinctions, course and document identity',async()=>{
  const {ui,control,content}=setup();
  await ui.show('','',0);
  const list=control('.prompt-list');
  const filter=(id,value)=>{const menu=control('#prompt-'+id);menu.value=value;menu.change();};
  filter('discipline','Economics');
  filter('kind','Problem set');
  filter('demand','Replicate');
  assert.match(list.innerHTML,/Reproduce all Table III results/);
  assert.doesNotMatch(list.innerHTML,/Grading criteria|interest tax/i);
  assert.equal(list.innerHTML.match(/<article /g).length,1);
  assert.match(list.innerHTML,/#prompts\/mit-replication\/mit-replication-credit/);
  control('#prompt-reset').click();
  filter('evidence','Description only');
  assert.match(list.innerHTML,/Homestead/);
  assert.doesNotMatch(list.innerHTML,/<blockquote/);
  control('#prompt-reset').click();
  filter('level','Graduate');
  filter('discipline','Economics');
  assert.match(list.innerHTML,/child care costs/);
  assert.doesNotMatch(list.innerHTML,/Shiller/);
  await ui.show('rutgers-response','florida-homestead',0);
  assert.doesNotMatch(content.innerHTML,/<blockquote|<mark>/);
  await ui.show('guides','',0);
  assert.equal(content.innerHTML.match(/class="prompt-guide"/g).length,41);
  assert.match(content.innerHTML,/Catalog only on recheck/);
  const loaded=await ui.load();
  const exportData=table(ui.exportRows(loaded.rows));
  assert.equal(exportData.length,rows.length);
  for(const [i,row] of exportData.entries()){
    assert.equal(row.wording,rows[i].wording);
    assert.equal(row.course,rows[i].course);
    assert.equal(row.sha256,loaded.rows[i].doc.sha256);
    assert.equal(row.source,rows[i].source);
    if(row.kind==='Study guide') assert.equal(row.evidence,'Exam preparation');
    if(row.evidence==='Questions and tasks') assert.ok(['item','excerpt'].includes(row.extent));
  }
});

test('every comparison opens two passages and the standalone edition is reproducible',async()=>{
  const {ui,content}=setup();
  const pairs=data('prompt-pairs');
  unique(pairs.map(p=>[p.left,p.right].sort().join('/')));
  for(const p of pairs){
    assert.ok(get(p.left) && get(p.right) && p.left!==p.right && p.question && p.label);
    await ui.show(p.left,p.right,0);
    assert.equal(content.innerHTML.match(/class="prompt-card"/g).length,2);
    assert.ok(content.innerHTML.includes(get(p.right).source));
    assert.ok(content.innerHTML.includes(get(p.left).source));
  }
  const page=edition();
  assert.equal(page,edition());
  assert.doesNotMatch(page,/<script[^>]+src=|<link[^>]*href=|\bfetch\(/i);
  assert.equal(page.split('</noscript>')[0].match(/<article /g).length,rows.length);
});
