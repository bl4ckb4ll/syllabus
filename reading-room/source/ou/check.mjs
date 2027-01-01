import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {build, names, source} from './build.mjs';

function rows(input) {
  const [head,...lines]=input.trimEnd().split('\n');
  const keys=head.split('\t');
  assert.equal(new Set(lines).size,lines.length,head);
  return lines.map((line,i)=>{
    const fields=line.split('\t');
    assert.equal(keys.length,fields.length,head+' at '+(i+2));
    return Object.fromEntries(keys.map((k,j)=>[k,fields[j]]));
  });
}
const data=Object.fromEntries(names.map(n=>[n,rows(source(n))]));
const codes=items=>new Set(items.map(r=>r.module_code));
const index=codes(data.modules);
const byCode=(table,code)=>data[table].filter(r=>r.module_code===code);
const sum=field=>data.assessments.reduce((n,a)=>n+Number(a[field]),0);

// The two public indexes on 1 Jan 2027, excluding the eight Access listings.
// Review the actual code/title/level/credit diff before replacing this fingerprint.
const frame=source('modules').trimEnd().split('\n').map(s=>s.split('\t').slice(0,4).join('\t')).join('\n')+'\n';
assert.equal(createHash('sha256').update(frame).digest('hex'),'8df568b303a2b67da4ec09f9de7ea390db784c1709dec762ac96d08433f64e39');
assert.equal(index.size,348);
for(const name of ['modules','materials','assessments']) {
  assert.equal(data[name].length,348);
  assert.deepEqual(codes(data[name]),index);
}
for(const [level,n] of Object.entries({'OU level 1':57,'OU level 2':84,'OU level 3':94,Postgraduate:113}))
  assert.equal(data.modules.filter(r=>r.level===level).length,n);
for(const [name,items] of Object.entries(data)) for(const r of items){
  const c=r.module_code;
  assert.equal(index.has(c),name!=='other-modules',name+' '+c);
  assert.ok(r.source_url);
  for(const [key,url] of Object.entries(r)) if(key.endsWith('_url')){
    const u=new URL(url);
    assert.ok(u.protocol==='https:' && /(^|\.)open\.(ac\.uk|edu)$/.test(u.hostname)&&!u.username&&!u.password,url);
  }
  if(name==='modules'){
    assert.equal(r.index_url,'https://www.open.ac.uk/'+(r.level==='Postgraduate'?'postgraduate':'courses')+'/modules/');
    assert.equal(r.source_url,r.index_url+c.toLowerCase()+'/');
  }
  if(['materials','assessments'].includes(name)){
    const url=new URL(r.source_url);
    assert.ok(url.pathname.toLowerCase().endsWith('/'+c.toLowerCase()+(url.hostname==='css2.open.ac.uk'?'.htm':'/')),c);
    assert.ok(r.materials||r.assessment);
  }
}
for(const a of data.assessments){
  assert.equal(a.tutor_marked,a.assessment.match(/(\d+) tutor-marked assignment/i)?.[1]||'');
  assert.equal(a.interactive_computer_marked,a.assessment.match(/(\d+) interactive computer-marked assignment/i)?.[1]||'');
  assert.equal(a.final_assessment,/end-of-module assessment/i.test(a.assessment)?'yes':'');
  assert.equal(a.exam,/no examination/i.test(a.assessment)?'no':/examination/i.test(a.assessment)?'yes':'');
  if(!a.tutor_marked&&!a.interactive_computer_marked&&!a.final_assessment&&a.exam!=='yes'){
    assert.ok(['BXR868','BXR873'].includes(a.module_code));
    assert.match(a.assessment,/no formal submissions/);
  }
}
assert.equal(sum('tutor_marked'),1189);
assert.equal(sum('interactive_computer_marked'),156);
assert.equal(byCode('assessments','MU123')[0].interactive_computer_marked,'5');
assert.equal(byCode('assessments','A233')[0].tutor_marked,'4');
for(const r of data.readings){
  assert.ok(r.title && ['set book','option','supplied','recommended','studied'].includes(r.role));
  if(r.isbn){
    assert.match(r.isbn,/^97[89]\d{10}$/);
    assert.equal([...r.isbn].reduce((n,d,i)=>n+Number(d)*(i%2?3:1),0)%10,0,r.title);
  }
}
assert.equal(data.readings.filter(r=>r.isbn).length,136);
assert.equal(byCode('readings','A233').length,13);
assert.equal(byCode('readings','A233').find(r=>r.isbn==='9781857988826').title,'The Dispossessed');
assert.equal(byCode('readings','A893').filter(r=>r.role==='set book').length,4);
assert.equal(byCode('readings','A112').filter(r=>r.role==='option').length,2);
assert.equal(byCode('readings','L301').filter(r=>r.role==='option').length,3);
assert.equal(byCode('readings','A240').length,14);
assert.equal(byCode('readings','A335').length,16);
const open=rows(readFileSync(new URL('../../web/data/open-courses.tsv',import.meta.url),'utf8'));
for(const e of data.examples){
  if(e.kind==='openlearn_extract'){
    const item=open.find(c=>c.id===e.openlearn_id && c.provider==='openlearn');
    assert.ok(item && item.url===e.material_url && item.title===e.title,e.title);
  }
}
assert.equal(codes(data.examples).size,174);
assert.deepEqual(codes(data.examples.filter(e=>e.kind==='sample_assignment')),new Set(['MST124','MU123']));
const paths=data.pathways;
assert.deepEqual([...index].filter(c=>!codes(paths).has(c)),['SXM150','WXM151']);
assert.equal(new Set(paths.map(p=>p.qualification_code)).size,159);
assert.equal(codes(paths.filter(p=>p.stage!=='Earlier award')).size,338);
for(const p of [...paths,...data['other-modules']]){
  assert.ok(p.stage&&p.rule&&p.qualification&&p.qualification_code,p.module_code);
  assert.ok(['required','option','choice','route-required','route-choice','conditional','example'].includes(p.role));
}
const a233=byCode('pathways','A233');
assert.ok(a233.some(r=>r.qualification_code==='Q66'&&r.stage==='2'&&r.role==='required'));
assert.ok(a233.some(r=>r.qualification_code==='Q86'&&r.stage==='2'&&r.role==='choice'));
const html=build();
assert.equal(html,build());
const bundled=JSON.parse(html.match(/id="dataset" type="application\/json">([\s\S]+?)<\/script>/)[1]);
for(const name of names) assert.equal(bundled[name],source(name));
assert.doesNotMatch(html,/<script src=/);
console.log('OU · '+index.size+' modules · '+data.readings.length+' reading records · '+data.examples.length+' examples · '+paths.length+' pathway entries');
