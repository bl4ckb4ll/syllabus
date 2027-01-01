'use strict';
const main = document.querySelector('main');
const tables = ['modules','materials','assessments','examples','readings','pathways','other-modules','tasks'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const source = (url,label='Source') => /^https:\/\//.test(url)
  ? '<a target="_blank" rel="noopener noreferrer" class="ref" href="'+esc(url)+'">'+esc(label)+'</a>' : '';
const link = (code,name,kind='module') => '<a href="#'+kind+'/'+esc(code)+'">'+esc(name)+'</a>';
const text = s => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const group = (rows,key) => {
  const result = new Map();
  for(const r of rows) {
    if(!result.has(r[key])) result.set(r[key],[]);
    result.get(r[key]).push(r);
  }
  return result;
};
function parse(s){
  const [header,...lines]=s.trimEnd().split(/\r?\n/), keys=header.split('\t');
  return lines.map(line=>Object.fromEntries(line.split('\t').map((value,i)=>[keys[i],value])));
}
async function load(){
  const embedded = document.getElementById('dataset').textContent;
  const local = embedded ? JSON.parse(embedded) : null;
  return Object.fromEntries(await Promise.all(tables.map(async name=>{
    if(local) return [name,parse(local[name])];
    const response = await fetch('data/ou-'+name+'.tsv');
    if(!response.ok) throw Error(name);
    return [name,parse(await response.text())];
  })));
}
const stage = s => /^\d$/.test(s) ? 'Stage '+s : s;
function showBook(b){
  return '<article><div class="eyebrow">'+esc(b.role)+'</div><p class="reading">'+esc(b.title)+'</p>'+
    (b.author?'<p>'+esc(b.author)+'</p>':'')+'<p class="note">'+esc(b.note)+'</p><p class="note">'+
    (b.isbn?'ISBN '+esc(b.isbn)+' · ':'')+source(b.source_url)+'</p></article>';
}
function showRoute(r,heading){
  return '<article><div class="note">'+esc(stage(r.stage))+' · '+esc(r.role.replaceAll('-',' '))+'</div><strong>'+
    heading+'</strong><p>'+esc(r.rule)+'</p>'+source(r.source_url,'OU listing')+'</article>';
}
function hero(tag,title,subtitle){
  return '<div class="hero"><div class="eyebrow">'+esc(tag)+'</div><h1>'+esc(title)+'</h1><div class="sub">'+esc(subtitle)+'</div></div>';
}
function start(data){
  const modules = new Map(data.modules.map(m=>[m.module_code,m]));
  const byModule = Object.fromEntries(tables.map(k=>[k,group(data[k],'module_code')]));
  const routes = group(data.pathways,'qualification_code');
  const outside = group(data['other-modules'],'qualification_code');
  const get = (key,c)=>byModule[key].get(c)||[];
  const filters = {};
  function showModule(c){
    const m=modules.get(c), books=get('readings',c), examples=get('examples',c), paths=get('pathways',c);
    const a=get('assessments',c)[0];
    const materials=get('materials',c);
    const tasks=get('tasks',c);
    const work = tasks.map(t=>'<p>'+esc(t.detail)+' '+source(t.source_url)+'</p>').join('');
    const pathLinks = paths.map(p=>showRoute(p,link(p.qualification_code,p.qualification+' ('+p.qualification_code+')','qualification'))).join('');
    const short = '<p>Scotland’s Young Applicants in Schools Scheme offers this short module. Its 10 credits cannot transfer towards an OU degree. '+
      source('https://university.open.ac.uk/scotland/study/school-and-educator-opportunities/choosing-yass-modules','Credit rules')+'</p>';
    const samples = examples.map(e=>'<article><div class="eyebrow">'+esc(e.kind.replaceAll('_',' '))+'</div><strong>'+
        source(e.material_url,e.title)+'</strong><p>'+esc(e.detail)+'</p>'+
        (e.source_url!==e.material_url?source(e.source_url,'How it connects'):'')+'</article>').join('');
    main.innerHTML=hero('The Open University · '+c,m.title,m.level+' · '+m.credits+' credits')+
      '<div class="links">'+source(m.source_url,'Official module page')+' <a class="ref" href="#modules">All modules</a></div>'+
      '<div class="sheet"><section><h2>What would I submit?</h2><div class="callout"><p>'+esc(a.assessment)+'</p>'+
      '<p class="note">'+esc(a.presentation)+' · '+source(a.source_url,'Coursework details')+'</p></div>'+work+
      '<h2>Teaching materials</h2>'+materials.map(r=>'<p>'+esc(r.materials)+' '+source(r.source_url)+'</p>').join('')+
      (samples?'<h2>Try the work</h2><p class="note">Samples can come from an earlier version of the module.</p>'+samples:'')+
      '<h2>Reading list</h2>'+(books.length?books.map(showBook).join(''):'<p>We have no named titles for this module. Check the study materials section on the OU page.</p>')+
      '</section><section><h2>Where does it count?</h2>'+(paths.length?pathLinks:short)+'</section></div>';
  }
  function showQualification(code){
    const rows=routes.get(code), other=outside.get(code)||[];
    const byStage=group(rows,'stage');
    const n=new Set(rows.map(x=>x.module_code)).size;
    main.innerHTML=hero('Qualification · '+code,rows[0].qualification,n+' distinct modules in this index')+
      '<p class="note">Follow one route at a time. The same module can appear in several option groups. Check availability and prerequisites with the OU.</p>'+
      (other.length?'<details><summary>Additional entries outside the 348-module list ('+other.length+')</summary>'+
        other.map(r=>showRoute(r,esc(r.module_code))).join('')+'</details>':'')+
      [...byStage].map(([s,choices])=>'<section><h2>'+esc(stage(s))+'</h2>'+
        choices.map(r=>showRoute(r,link(r.module_code,r.module_code+' · '+modules.get(r.module_code).title))).join('')+'</section>').join('');
  }
  const choices = [
    ['all','All modules'],['books','Named readings'],['examples','Study examples'],['sample','Sample assignments']
  ];
  const levels = ['OU level 1','OU level 2','OU level 3','Postgraduate'];
  function showIndex(kind){
    const isModules=kind==='modules', isBooks=kind==='readings';
    const state=filters[kind]??={q:'',level:'',has:'all'};
    const count=routes.size;
    const subtitle=isModules?'235 undergraduate and 113 postgraduate listings. Explore the reading, coursework and qualifications attached to each module.':
      isBooks?'Search by title, author, ISBN or module. Select a title to see how the module uses it.':
      'Follow a qualification through its compulsory modules and options. Earlier awards and illustrative routes are marked in the listings.';
    const title=isModules?'The Open University':isBooks?'Books by module':'Qualification pathways';
    const heading=isModules?'348 modules':isBooks?data.readings.length+' reading records':count+' qualifications';
    const options=items=>items.map(([v,n])=>'<option value="'+esc(v)+'">'+esc(n)+'</option>').join('');
    main.innerHTML=hero(isModules?'Blackball · '+heading:'The Open University · '+heading,title,subtitle)+
      '<div class="tools"><label>Search<input type="search" id="search" placeholder="'+
      (isBooks?'Le Guin, Jane Eyre, ISBN':isModules?'Module, book or qualification':'Programme or qualification code')+'"></label>'+
      (isModules?'<label>Level<select id="level">'+options([['','All levels'],...levels.map(l=>[l,l])])+'</select></label>'+
        '<label>Show<select id="has">'+options(choices)+'</select></label>':'')+'</div>'+
      '<div class="examples">'+link('A233','A233 · The novel')+link('MU123','MU123 · Sample assignment')+
      link('Q66','Q66 · English literature','qualification')+'</div><p role="status" id="count"></p><div id="results"></div>';
    const search=document.querySelector('#search'),level=document.querySelector('#level'),has=document.querySelector('#has');
    search.value=state.q;
    if(isModules){level.value=state.level;has.value=state.has;}
    let list=[];
    if(isModules){
      list=data.modules.map(m=>{
        const c=m.module_code, books=get('readings',c), samples=get('examples',c);
        const info=[m.level,m.credits+' credits'];
        if(books.length) info.push(books.length===1?'1 reading':books.length+' readings');
        return {c,title:m.title,sub:info.join(' · '),level:m.level,books:books.length,examples:samples.length,
          sample:samples.some(x=>x.kind==='sample_assignment'),
          extra:[...books.flatMap(b=>[b.title,b.author,b.isbn]),...get('pathways',c).flatMap(r=>[r.qualification_code,r.qualification]),...samples.map(e=>e.title)].join(' ')};
      });
    } else if(isBooks){
      list=data.readings.map(b=>({c:b.module_code,title:b.title,sub:[b.author,b.role].filter(Boolean).join(' · '),extra:b.isbn}));
    } else {
      list=[...routes].map(([c,rs])=>({c,title:rs[0].qualification,sub:rs[0].stage==='Earlier award'?'Earlier award':new Set(rs.map(x=>x.module_code)).size+' indexed',extra:rs.map(x=>x.module_code).join(' ')}));
    }
    list.sort((a,b)=>a.title.localeCompare(b.title,'en'));
    for(const item of list) item.haystack=text([item.c,item.title,item.sub,item.extra].join(' '));
    function update(){
      state.q=search.value;
      if(isModules){state.level=level.value;state.has=has.value;}
      const words=text(state.q).split(' ');
      const hits=list.filter(r=>(!state.level||state.level===r.level)&&(state.has==='all'||r[state.has])&&words.every(w=>r.haystack.includes(w)));
      document.querySelector('#count').textContent=hits.length+' of '+list.length+' '+(isBooks?'reading records':kind);
      document.querySelector('#results').innerHTML=hits.map(r=>'<a class="row" href="#'+(kind==='qualifications'?'qualification':'module')+'/'+esc(r.c)+
        '"><b>'+esc(r.c)+'</b><strong>'+esc(r.title)+'</strong><small>'+esc(r.sub)+'</small></a>').join('')||'<p>Try a shorter title or clear the filters.</p>';
    }
    search.oninput=update;
    if(isModules) level.onchange=has.onchange=update;
    update();
  }
  function render(){
    const [view,id]=location.hash.slice(1).split('/');
    const tab=view==='qualification'||view==='qualifications'?'qualifications':view==='readings'?'readings':'modules';
    document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    if(view==='module'&&modules.has(id)) showModule(id);
    else if(view==='qualification'&&routes.has(id)) showQualification(id);
    else showIndex(tab);
    document.title=main.querySelector('h1').textContent+' · Blackball Syllabus';
    window.scrollTo(0,0);
  }
  window.addEventListener('hashchange',render);
  render();
}
load().then(start).catch(error=>{
  console.error(error);
  main.textContent='The catalogue could not load. Open it from the Reading Room server or use the single-file edition.';
});
