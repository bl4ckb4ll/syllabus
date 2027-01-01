'use strict';

// Both the Reading Room and the printable edition render the same reviewed rows.
const syllabusGuide = (() => {
  const html = value => String(value).replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const source = (url, label) => !/^https:\/\//.test(url) ? html(label) : `<a target="_blank" rel="noopener noreferrer" href="${html(url)}">${html(label)} ↗︎</a>`;
  const jump = (route, label) => `<a href="#syllabi/${html(route)}">${html(label)}</a>`;
  const fields = [['example','In this section'], ['readings','Reading & materials'], ['work','Student work'],
    ['role','Place in the program'], ['question','A question from Blackball']];
  const heading = row => row.topic === 'degree' ? row.title : row.institution;
  const title = row => row.topic === 'degree' ? row.program : row.title;
  const syllabusLabel = row => ({summary:'Public syllabus', proposal:'Annotated proposal', syllabus:'Syllabus'})[row.kind];
  const ids = list => list.split(' ').filter(Boolean);

  function links(row) {
    return `<div class="sg-links" data-prompt-guide="${html(row.id)}">${source(row.syllabus_url, syllabusLabel(row))}
      ${row.extra_url ? source(row.extra_url, row.extra_label) : ''}
      ${source(row.role_url, 'Program context')}
      ${typeof promptUI!=='undefined' && promptUI.hasGuide(row.id) ? '<a href="#prompts/course/'+html(row.id)+'">Assignment evidence</a>' : ''}</div><p class="sg-locator">${html(row.locator)}</p>`;
  }

  function identity(row) {
    return `<div class="sg-code">${html(row.code)} · ${html(row.term)}</div>
      <h3>${html(heading(row))}</h3><p class="sg-by">${html(title(row))} · ${html(row.teacher)}</p>
      ${row.kind === 'proposal' ? '<b class="sg-flag">Proposed changes · adoption unknown</b>' : ''}`;
  }

  function offering(row,expanded = false) {
    return `<article class="sg-course" id="course-${row.id}">${identity(row)}
      <p class="sg-example">${html(row.example)}</p>
      <details${expanded===true?' open':''}><summary>Readings and assignments</summary>
        <dl>${fields.slice(1).map(([key,label]) =>
          `<dt>${label}</dt><dd>${html(row[key])}</dd>`).join('')}</dl>
      </details>${links(row)}</article>`;
  }

  function exercise(topic, portable) {
    const readHere = !portable && topic.id === 'philosophy';
    return `<aside class="sg-try"><h3>Try it</h3><div><p>${html(topic.prompt)}</p>
      ${source(topic.url,topic.reading)}${readHere ? ' · <a href="#read/apology/u3401">Open the USF shelf copy</a>' : ''}
      <small>${html(topic.edition)}</small></div></aside>`;
  }

  function degreeTable(paths, rows, portable) {
    function slot(id) {
      if (id === 'ssc-301') return `<li class="sg-gap">SSC 301 · Contemporary Issues in the Social Sciences.
        ${source('https://catalog.uncg.edu/courses/ssc/', 'Catalog only')} · Syllabus missing.</li>`;
      const row = rows.find(r => r.id === id);
      const label = row.code.split('-')[0] + ' · ' + row.title;
      return `<li>${portable ? `<a href="#course-${id}">${html(label)}</a>` : jump('course/'+id,label)}</li>`;
    }
    const columns = [['humanities','Humanities','One course in each of four fields, then three more in one field. Here the emphasis is literature.'],
      ['social_sciences','Social sciences','Three departments, then three more courses in one department. Here the emphasis is sociology. A prior or additional major in that field rules it out.']];
    return `<p class="sg-note">Fall 2026 examples across class years. The core, midpoint seminar where listed, and capstone are fixed. Blackball chose the distribution and emphasis courses. The selections do not establish scheduling or individual eligibility.</p>
      <div class="sg-grid sg-paths">${columns.map(([key,name,rule]) => {
        const list = paths.flatMap(stage => ids(stage[key]));
        const found = rows.filter(row => list.includes(row.id));
        return `<section><h3>${name}</h3><p class="sg-code">${found.length} of ${list.length} syllabi · ${source(found[0].role_url,'Degree rules')}</p>
          <p>${rule}</p>${paths.filter(stage => stage[key]).map(stage =>
            `<h4>${html(stage.stage)}</h4><ul>${ids(stage[key]).map(slot).join('')}</ul>`).join('')}</section>`;
      }).join('')}</div>
      <p class="sg-note">The public sections list grading and purchases. They omit instructors and weekly reading calendars. An empty shopping list can still mean plenty to read. SSC 350, for instance, requires a book review.</p>`;
  }

  function topicPage(topic, data, portable = false, offline = false) {
    const rows = data.syllabi.filter(row => row.topic === topic.id);
    const degree = topic.id === 'degree';
    const order = data['syllabus-paths'].flatMap(stage => ids(stage.humanities + ' ' + stage.social_sciences));
    if (degree) rows.sort((a,b) => order.indexOf(a.id) - order.indexOf(b.id));
    return `<section class="sg-topic" id="syllabi/${topic.id}">
      <div class="sg-code">${degree ? 'UNC Greensboro' : html(topic.subject)} · ${rows.length} ${degree ? 'public syllabi' : 'courses'}</div>
      <h2>${html(topic.heading)}</h2><p class="sg-intro">${html(topic.intro)}</p>
      ${degree ? degreeTable(data['syllabus-paths'], rows, portable) : ''}
      ${exercise(topic,portable || offline)}
      ${degree ? `<p class="sg-note">For a survey example, see ${source('https://www.pewresearch.org/short-reads/2019/01/29/good-jobs-vs-jobs-survey-experiments-can-measure-the-effects-of-question-wording-and-more/', 'Pew’s experiment with “jobs” and “good jobs”')}. Blackball chose this example.</p>` : ''}
      <div class="sg-tools">${portable ? '<a href="#contents">Back to contents ↑</a>' : jump('pair/'+topic.left+'/'+topic.right,'Compare two courses →')}</div>
      <div class="sg-grid">${rows.map(row=>offering(row)).join('')}</div></section>`;
  }

  function pairPage(rows, left, right) {
    const selected = [left,right].map(id => rows.find(row => row.id === id));
    if (!selected.every(Boolean) || left === right) return unavailable();
    const chooser = selected.map((row,i) => `<div><label>${i ? 'Second' : 'First'} course
      <select id="sg-choice-${i}">${rows.map(r =>
        `<option value="${r.id}" ${r===row?'selected':''} ${r===selected[1-i]?'disabled':''}>${html(r.institution+' · '+r.code+' · '+r.title)}</option>`
      ).join('')}</select></label>${identity(row)}</div>`).join('');
    const line = (name,render) => `<section class="sg-line"><h3>${name}</h3><div class="sg-grid">${selected.map(row =>
      `<div><span class="sg-mobile">${html(row.topic==='degree'?row.code:row.institution)}</span>${render(row)}</div>`).join('')}</div></section>`;
    return `<div class="sg-pair"><h2>Compare courses</h2><div class="sg-grid">${chooser}</div>
      ${fields.map(([key,label])=>line(label,row=>html(row[key]))).join('')}
      ${line('Sources',row=>links(row)+' '+jump(row.topic,'More in this subject'))}</div>`;
  }

  const unavailable = () => `<p>Choose two different courses. ${jump('all','Browse all syllabi')}</p>`;
  function mast(rows) {
    return `<div class="sg-head"><h1>Liberal arts syllabi</h1><p>${rows.length} course guides · ${new Set(rows.map(r=>r.institution)).size} institutions</p></div>`;
  }

  function scope(rows) {
    const count = kind => rows.filter(r => r.kind === kind).length;
    return `<aside class="sg-scope"><b>About the course guides</b>
      <p>Blackball reviewed ${count('syllabus')} course syllabi, ${count('summary')} public syllabus summaries and ${count('proposal')} annotated proposal. Each example belongs to its listed term. Program rules can change. The links give the source for each claim.</p>
      <p>These course guides contain selections. “Try it” and the questions are Blackball’s own. A syllabus describes planned work. It cannot tell us what students finished or what a degree did for their income.</p></aside>`;
  }

  function portableGuide(data) {
    const topics = data['syllabus-topics'];
    return `<div class="sg" id="contents">${mast(data.syllabi)}
      <nav class="sg-menu" aria-label="Contents">${jump("lists","Reading lists")}${jump("regions","Regional studies")}${topics.map(t=>jump(t.id,t.subject)).join('')}</nav>
      ${topics.map(t=>topicPage(t,data,true)).join('')}${scope(data.syllabi)}${printableLists(data)}</div>`;
  }

  const listNames=['arts-courses','arts-readings','arts-regions','arts-programs','arts-tasks','arts-phone','phone-works'];
  const examples=[
    ['Reed College','Which books of the Iliad?','Fall 2017 and fall 2025','reed-fall-2017','reed-fall-2025','Iliad'],
    ['Texas A&M International','Frankenstein by the page','Two sections of ENGL 2323','eng-tx-2026-spring-27472','eng-tx-2026-fall-18913','Frankenstein'],
    ['UT Austin','Ukraine through two syllabi','Forms of Dissent in 2016 and 2018','reg-utaustin-cl305-s16','reg-utaustin-cl305-s18',''],
    ['St. John’s College','When does Plato enter?','Annapolis and Santa Fe, fall 2026','sjc-freshman-26','sf-freshman-26','Plato']
  ];
  const regionalExamples=[
    ['Rutgers and Hawaiʻi','The Rainy Spell','One class in 2017, two in 2023','reg-rutgers-korean221-s17','reg-uhm-eall282-s23','Rainy Spell'],
    ['Prague and Florida','Daisies','A blog discussion and a film screening','reg-aau-hss260-f26','reg-uf-eus3100-f25','Daisies'],
    ['UT Austin','Writing about Rumi','Compare the Lewis pages and the papers','reg-utaustin-rumi-s14','reg-utaustin-rumi-s20','Lewis'],
    ['Emory and UT Austin','Season of Migration to the North','One week or three meetings?','reg-emory-nature-arabic','reg-utaustin-arabic-lit-f10','Season of Migration'],
    ['UT Austin','How much Sindbad?','Two meetings in 2020, one in 2023','reg-utaustin-nights-f20','reg-utaustin-nights-s23','Sindbad'],
    ['Rochester','Required to optional','Leaning on Legionnaires in 2022 and 2025','reg-rochester-psc108-f22','reg-rochester-psc108-f25','Leaning on Legionnaires'],
    ['Wisconsin–Madison','The Polish Peasant','Which pages remained in 2018?','reg-wisc-hist425-s14','reg-wisc-hist425-s18','Polish Peasant'],
    ['Washington','Lithuania: Independent Again','One excerpt and a term of chapters','reg-uw-scand344-w08','reg-uw-scand454-a08','Landsbergis']
  ];
  const folded=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const lookupKey=r=>r.author+'\t'+r.title;
  const bothKey=r=>r.author && folded(r.author)+'\t'+folded(r.title);
  const byList = new WeakMap();
  function collection(data) {
    if (byList.has(data)) return byList.get(data);
    const phoneBooks=new Map(data['phone-works'].map(b=>[b.id,b]));
    const phone=new Map(data['arts-phone'].map(p=>[lookupKey(p),phoneBooks.get(p.reader)]));
    const regions=new Map(data['arts-regions'].map(r=>[r.course,r]));
    const programs=data['arts-programs'].map(p=>({...p,ids:p.courses.split(',').filter(Boolean)}));
    const entries=data['arts-courses'].map(c=>({...c,items:[],tasks:[],region:regions.get(c.id),programs:[],
      search:folded([c.institution,c.subject,c.code,c.title,c.term,c.instructor,c.kind,regions.get(c.id)?.area].join(' '))}));
    const index=new Map(entries.map(c=>[c.id,c]));
    for (const task of data['arts-tasks']) index.get(task.course).tasks.push(task);
    for (const row of data['arts-readings']) {
      const course=index.get(row.course), region=course.region;
      const companion=region?.companion_locator && row.locator.startsWith(region.companion_locator+' ');
      course.items.push({...row,phone:phone.get(lookupKey(row)),
        evidence_url:companion?region.companion:course.source,
        evidence_sha256:companion?region.companion_sha256:course.sha256,
        search:folded([row.author,row.title,row.portion,row.locator].join(' '))});
    }
    for (const program of programs) for (const id of program.ids) index.get(id).programs.push(program);
    const built={entries,index,phone,programs};
    byList.set(data,built);
    return built;
  }

  function filterLists(entries,{query='',school='',subject='',status='',area='',country='',mobile=false,assigned=false,work=false}={}) {
    const terms=folded(query).split(' ').filter(Boolean);
    const found=[];
    for (const c of entries) {
      if (area && c.region?.area!==area || country && c.region?.country!==country) continue;
      if (school && c.institution!==school || subject && c.subject!==subject) continue;
      if (work && !c.tasks.length) continue;
      if (assigned && (!c.term || c.term.includes('2027') || c.term.includes('(inferred)') || c.kind==='program list' || c.kind==='representative syllabus')) continue;
      const need=terms.filter(word=>!c.search.includes(word));
      const items=c.items.filter(r=>(!mobile || r.phone) && (!status || r.status===status)
        && (!assigned || r.status==='required' || r.status==='scheduled')
        && need.every(word=>r.search.includes(word)));
      if (items.length) found.push({c,items});
    }
    return found;
  }

  const countLabel=(n,s)=>n.toLocaleString('en-US')+' '+s+(n===1?'':'s');
  const artsRoute=(id,other)=>returnPage+'/'+id+(other?'/'+other:'');
  const entryLabel=c=>[c.institution,c.code,c.title,c.term,c.instructor].filter(Boolean).join(' · ');
  const listPair=(one,two)=>jump(artsRoute(one,two),'Compare these lists');
  const badge=status=>'<span class="la-badge la-'+status+'">'+html(status)+'</span>';
  const blankFilters=()=>({query:'',school:'',subject:'',status:'',mobile:false,assigned:false});
  const listFilters=blankFilters();
  const regionalDefaults={...blankFilters(),area:'',country:'',work:false};
  const regionalFilters={...regionalDefaults};
  let pinned='',limit=18,returnPage='lists';
  const programLabel=p=>[p.institution,p.program,p.credential,p.year||'Year unstated'].join(' · ');
  function programDetails(p,index,links=true) {
    const choices=p.ids.map(id=>{
      const c=index.get(id);
      const label=[c.code,c.title,c.term].filter(Boolean).join(' · ');
      return '<li>'+(links?jump(artsRoute(id),label):html(label))+'</li>';
    });
    return `<article class="la-program">
      <div class="sg-code">${html(p.area)} · ${html(p.country)} · ${html(p.credential)}</div>
      <h3>${html(p.program)}</h3><p class="sg-by">${html(p.institution)} · ${html(p.year||'Catalog year unstated')}</p>
      <p>${html(p.requirements)}</p>
      <p>${source(p.source,'Program requirements')} <span class="sg-locator">${html(p.locator)}</span></p>
      <details class="sg-locator"><summary>Source fingerprint</summary>SHA-256 · ${html(p.sha256)}</details>
      ${choices.length?`<details><summary>${countLabel(choices.length,'matching list')}</summary><ul>${choices.join('')}</ul></details>`:
        '<p class="sg-note">No specific course match verified here.</p>'}
    </article>`;
  }
  function programCompare({programs,index}) {
    if (programs.length<2) return '';
    const first=programs.find(p=>p.institution==='The University of Texas at Austin' && p.program==='Middle Eastern Studies') || programs[0];
    const second=programs.find(p=>p.institution==='Florida State University' && p.program==='Middle Eastern Studies') || programs.find(p=>p!==first);
    const options=programs.map((p,i)=>({i,label:programLabel(p)})).sort((a,b)=>a.label.localeCompare(b.label));
    return `<details class="la-programs"><summary>Compare requirements · ${countLabel(programs.length,'catalog record')}</summary>
      <p class="sg-note">These selectors cover all regional catalogs independently of the reading filters. Majors, concentrations, minors, certificates and clusters have different rules. A course can be one option. Catalog and syllabus years can differ. Two catalogs describe the same Florida certificate.</p>
      <div class="sg-grid">${[first,second].map((p,i)=>`<section>
        <label>${i?'Second':'First'} program<select data-program="${i}">${options.map(o=>`<option value="${o.i}" ${programs[o.i]===p?'selected':''}>${html(o.label)}</option>`).join('')}</select></label>
        <div aria-live="polite">${programDetails(p,index)}</div></section>`).join('')}</div></details>`;
  }
  function listIndex(catalog,regional) {
    const {entries}=catalog;
    const examplesHere=regional?regionalExamples:examples;
    const selectField=(key,title,values,labels={})=>`<label>${title}<select id="la-${key}"><option value="">All ${title.toLowerCase()}</option>
      ${values.map(v=>`<option value="${html(v)}">${html(labels[v]||v)}</option>`).join('')}</select></label>`;
    const options=k=>[...new Set(entries.map(c=>c[k]))].sort();
    return `<section class="la-index">
      <h2>${regional?'Regional studies':'What would I read?'}</h2>
      ${regional?`<p class="sg-intro">Compare two syllabi or open a course to see the readings, films and writing assignments. Each list has one primary area. Country refers to the institution.</p>
        ${programCompare(catalog)}
        <div class="la-form la-regions">
          ${selectField('area','Areas',[...new Set(entries.map(c=>c.region.area))].sort())}
          ${selectField('country','Countries',[...new Set(entries.map(c=>c.region.country))].sort(),{US:'United States',PL:'Poland',CZ:'Czechia',HU:'Hungary'})}
        </div>`:'<p class="sg-intro">Search a book or an instructor, then compare the pages assigned. Each date or portion counts separately.</p>'}
      <div class="la-form"><label>Book, author, instructor or course
        <input id="la-query" type="search" placeholder="${regional?'Try Daisies, Rumi or Rainy Spell':'Try Frankenstein, Zhadan or HUM 110'}"></label>
        ${selectField('school','Schools',options('institution'))}
        ${selectField('subject','Subjects',options('subject'))}
        ${selectField('status','Labels',['required','scheduled','listed','optional'])}
      </div>
      <div class="la-tools"><label><input type="checkbox" id="la-assigned"> Required or scheduled through 2026</label>
        ${regional?'<label><input type="checkbox" id="la-work"> Has assignment details</label>':''}
        <label><input type="checkbox" id="la-mobile"> Has a dumbphone edition</label>
        <button id="la-reset" class="linkbutton">Clear filters</button>
        <details><summary>How to read the labels</summary>
        <p>Required means the source specifies a required text. Scheduled means a reading is assigned for a meeting or described as planned. Listed means the school names the work without establishing a requirement. Optional includes recommendations and electives.</p>
        <p>A required textbook can also appear as dated excerpts. Lists are partial and include some films. Counts describe the records here and say nothing about enrollment or completion. The date filter leaves out undated and inferred terms, representative syllabi, general program lists and lists spanning 2027. Warsaw year labels denote course cycles. Numbered bibliographies alone count as listed. Assignment details apply to the course. A deadline on a reading date alone cannot identify the text for a paper.</p></details></div>
      <div id="la-pinned"></div>
      <div id="la-examples" class="la-examples">${examplesHere.map(([school,heading,sub,a,b])=>
        `<a href="#syllabi/${artsRoute(a,b)}"><span class="sg-code">${html(school)}</span><strong>${html(heading)}</strong><span>${html(sub)}</span></a>`).join('')}</div>
      <div class="la-tally"><p id="la-count" role="status"></p><button class="linkbutton" id="la-export">Save matching rows as TSV</button>
      ${regional?'<button class="linkbutton" id="la-tasks">Save assignments for these lists</button>':''}</div>
      <div id="la-results"></div>
      <button id="la-more" class="btn" hidden>Show more lists</button>
    </section>`;
  }

  function saveMatches(found) {
    const keys=['id','institution','subject','code','title','term','instructor','kind','scope'];
    const table=[[...keys,'status','author','reading','portion','locator','source','sha256','reader','area','country','companion','companion_sha256','companion_label','evidence_url','evidence_sha256']];
    for (const {c,items} of found) for (const r of items) {
      table.push([...keys.map(k=>c[k]),r.status,r.author,r.title,r.portion,r.locator,c.source,c.sha256,r.phone?.id||'',
        c.region?.area||'',c.region?.country||'',c.region?.companion||'',c.region?.companion_sha256||'',c.region?.caption||'',
        r.evidence_url,r.evidence_sha256]);
    }
    saveTable(table,'Blackball-readings.tsv');
  }

  // A prompt can cover a choice or an entire week. Keep it once per course.
  function assignmentTable(found) {
    const table=[['course','institution','code','title','term','instructor','area','deadline_or_meeting','instructions','reading_evidence','locator','source','sha256']];
    for (const {c} of found) for (const t of c.tasks) {
      table.push([c.id,c.institution,c.code,c.title,c.term,c.instructor,c.region.area,t.deadline_or_meeting,
        t.instructions,t.reading_evidence,t.locator,t.source,c.sha256]);
    }
    return table;
  }

  function saveTable(table,filename) {
    const tsv=table.map(line=>line.map(v=>/^[=+@-]/.test(v)?"'"+v:v).join('\t')).join('\n')+'\n';
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([tsv],{type:'text/tab-separated-values;charset=utf-8'}));
    a.download=filename;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }

  function bindIndex({entries,index,programs},regional) {
    const filters=regional?regionalFilters:listFilters;
    const selectors=[...document.querySelectorAll('select[data-program]')];
    function updatePrograms() {
      for (const select of selectors) {
        for (const option of select.options) option.disabled=selectors.some(other=>other!==select && other.value===option.value);
        select.parentElement.nextElementSibling.innerHTML=programDetails(programs[select.value],index);
      }
    }
    for (const select of selectors) select.onchange=updatePrograms;
    updatePrograms();
    const control=key=>document.getElementById('la-'+key);
    let found;
    function results() {
      const first=index.get(pinned);
      control('pinned').innerHTML=first?`<div class="la-notice">Compare with <b>${html(entryLabel(first))}</b> <button class="linkbutton" data-pin="">Remove</button></div>`:'';
      control('examples').hidden=!!first || Object.values(filters).some(Boolean);
      control('count').textContent=countLabel(found.reduce((n,h)=>n+h.items.length,0),'reading record')+' in '+countLabel(found.length,'list')
        +(regional?' · '+countLabel(new Set(found.map(h=>h.c.institution)).size,'school'):'');
      control('export').disabled=!found.length;
      if (regional) {
        const n=found.reduce((sum,h)=>sum+h.c.tasks.length,0);
        control('tasks').disabled=!n;
        control('tasks').textContent='Save '+countLabel(n,'assignment record')+' for these lists';
      }
      control('results').innerHTML=found.length ? found.slice(0,limit).map(({c,items})=>{
        const sample=items[0], title=sample.title+(sample.portion?' · '+sample.portion:'');
        return `<article class="la-hit"><div>
          <span class="sg-code">${html(c.institution)} · ${html(c.term||(c.kind==="program list"?"Program list":"Term not stated"))}</span>
          <h3>${jump(artsRoute(c.id),[c.code,c.title].filter(Boolean).join(' · '))}</h3>
          <p class="sg-by">${html([c.subject,c.instructor,c.kind,c.tasks.length?countLabel(c.tasks.length,'assignment record'):''].filter(Boolean).join(' · '))}</p>
          <p>${badge(sample.status)} ${html(sample.author?sample.author+' · ':'')}${html(title)}</p></div>
          <div class="la-actions">${jump(artsRoute(c.id),items.length===c.items.length?countLabel(items.length,'record'):items.length+' of '+c.items.length+' match')}
          ${first && first.id!==c.id ? listPair(first.id,c.id)
            : `<button class="linkbutton" data-pin="${first?'':c.id}">${first?'Remove selection':'Compare with…'}</button>`}</div></article>`;
      }).join(''):'<p class="sg-note">No matching records. Try a shorter title or clear a filter.</p>';
      control('more').hidden=limit>=found.length;
    }
    function update(){
      for (const key of Object.keys(filters)) filters[key]=typeof filters[key]==='boolean'?control(key).checked:control(key).value;
      limit=18;
      found=filterLists(entries,filters);
      results();
    }
    function bind(){
      for (const [key,value] of Object.entries(filters)) {
        control(key)[typeof filters[key]==='boolean'?'checked':'value']=value;
        control(key).oninput=update;
      }
      update();
    }
    control('reset').onclick=()=>{
      Object.assign(filters,regional?regionalDefaults:blankFilters());
      bind();
    };
    control('more').onclick=()=>{limit+=30; results();};
    control('export').onclick=()=>saveMatches(found);
    if (regional) control('tasks').onclick=()=>saveTable(assignmentTable(found),'Blackball-assignments.tsv');
    document.querySelector('.la-index').onclick=event=>{
      const button=event.target.closest('[data-pin]');
      if (button) {pinned=button.dataset.pin; results(); control('query').focus();}
    };
    bind();
  }

  function access(r) {
    const query='title:('+r.title.replace(/[^\p{L}\p{N}]+/gu,' ').trim()+') AND mediatype:texts';
    const dest='https://www.abebooks.com/servlet/SearchResults?tn='+encodeURIComponent(r.title)+(r.author?'&an='+encodeURIComponent(r.author):'');
    const phone=r.phone;
    return `<details><summary>Find a copy${phone?' · Dumbphone available':''}</summary>
      <div class="sg-links">${source('https://archive.org/search?query='+encodeURIComponent(query),'Search Archive.org')}
      <a href="https://affiliates.abebooks.com/c/349003/77798/2029?u=${encodeURIComponent(dest)}" target="_blank" rel="sponsored noopener noreferrer">Search AbeBooks (affiliate) ↗︎</a></div>
      ${phone?`<p>${source(phone.source,phone.title)} · ${html(phone.detail)} The translation, pages or starting point may differ.</p>
        <p>Text <code>${html(phone.key)}</code> or <code>READ ${html(phone.id)}</code> to your reader number. <a href="sms:?body=READ%20${encodeURIComponent(phone.id)}">Draft SMS</a></p>`:''}</details>`;
  }

  function listHead(c) {
    const r=c.region;
    const companion=r?.companion?`<p>${source(r.companion,r.caption)}</p>
      <details class="sg-locator"><summary>Companion fingerprint</summary>SHA-256 · ${html(r.companion_sha256)}</details>`:'';
    const rules=!r?'':c.programs.length?c.programs.map(p=>`<details class="la-rule">
      <summary>${html(p.program)} · ${html(p.credential)}${p.year?" · "+html(p.year):""}</summary>
      <p>${html(p.requirements)}</p><p class="sg-locator">${source(p.source,p.year||'Catalog year unstated')} · ${html(p.locator)}</p>
      <p class="sg-locator">The catalog may describe another year or an elective. A course match does not make this reading a degree requirement.</p></details>`).join(''):
      '<p class="sg-locator">Course evidence only. No program link verified for this list.</p>';
    const work=c.tasks.length?`<details class="la-work"><summary>Student work · ${countLabel(c.tasks.length,'record')}</summary>
      ${c.tasks.map(t=>`<section><h4>${html(t.deadline_or_meeting)}</h4><p>${html(t.instructions)}</p>
        <p class="sg-note">${html(t.reading_evidence)}</p>
        <p class="sg-locator">${source(t.source,t.locator)}</p></section>`).join('')}</details>`:'';
    return `<div class="sg-code">${html(c.institution)}${r?' · '+html(r.area)+' · '+html(r.country):''}</div>
      <h3>${html(c.title)}</h3>
      <p>${html([c.code,c.term||(c.kind==='program list'?'Undated program list':'Term not stated'),c.instructor].filter(Boolean).join(' · '))}</p>
      <p class="sg-note">${html(c.scope)}</p>
      <p>${source(c.source,'Open '+c.kind)}</p>${work}
      <details class="sg-locator"><summary>Source fingerprint</summary>SHA-256 · ${html(c.sha256)}</details>${companion}${rules}`;
  }

  function detailPage({entries,index},left,right) {
    const selected=[index.get(left)];
    if (right) selected.push(index.get(right));
    const back=jump(returnPage,returnPage==='regions'?'← Regional studies':'← All reading lists');
    if (!selected.every(c=>c && entries.includes(c))||left===right) return `<p>Choose different lists. ${back}</p>`;
    const pair=selected.length===2;
    const starters=[...examples,...regionalExamples].find(e=>e[3]===left && e[4]===right);
    const headers=selected.map((c,i)=>`<section>
      <label>${pair?(i?'Second list':'First list'):'Reading list'}<select data-side="${i}">${entries.map(entry=>
        `<option value="${entry.id}" ${entry===c?'selected':''} ${entry===selected[1-i]?'disabled':''}>${html(entryLabel(entry))}</option>`).join('')}</select></label>
      ${listHead(c)}</section>`).join('');
    return `<div class="la-detail ${pair?'la-pair':''}">
      <p>${back}</p>
      <div class="la-columns">${headers}</div>
      ${pair?'':'<button class="linkbutton" id="la-pin-open">Compare with another list</button>'}
      <div class="la-tools"><label>Filter readings<input type="search" id="la-within" value="${html(starters?.[5]||'')}" placeholder="Author, title or portion"></label>
      ${pair?'<label><input type="checkbox" id="la-shared"> Same author and title on both lists</label>':''}
      <button class="linkbutton" id="la-full">Show all readings</button></div>
      ${pair?'<p class="sg-locator">Matching ignores case, accents and punctuation. It requires a named author. Different editions can match, and spelling variants can go unmatched.</p>':''}
      <div class="la-columns" id="la-items"></div>
      <p class="sg-note">AbeBooks links may earn a commission. A search does not establish access.</p>
      ${back}</div>`;
  }

  function bindDetail({index},left,right) {
    const selected=[left,right].filter(Boolean).map(id=>index.get(id));
    const pane=document.querySelector('.la-detail');
    if (!pane) return;
    for (const node of pane.querySelectorAll('select[data-side]')) node.onchange=()=>{
      const ids=selected.map(c=>c.id);
      ids[Number(node.dataset.side)]=node.value;
      location.hash='syllabi/'+artsRoute(...ids);
    };
    if (!right) pane.querySelector('#la-pin-open').onclick=()=>{pinned=left;location.hash='syllabi/'+returnPage;};
    const input=pane.querySelector('#la-within');
    if (!right) {
      const query=(returnPage==='regions'?regionalFilters:listFilters).query;
      if (filterLists(selected,{query}).length) input.value=folded(query).split(' ').filter(word=>!selected[0].search.includes(word)).join(' ');
    }
    const shared=pane.querySelector('#la-shared');
    const identities=selected.map(c=>new Set(c.items.map(bothKey).filter(Boolean)));
    function draw(){
      const need=folded(input.value).split(' ').filter(Boolean);
      pane.querySelector('#la-items').innerHTML=selected.map((c,i)=>{
        const rows=c.items.filter(r=>(!shared?.checked||identities[1-i].has(bothKey(r))) && need.every(word=>r.search.includes(word)));
        return `<section><h4>${html([c.institution,c.code||c.title,c.term].filter(Boolean).join(' · '))}</h4>
          <p class="sg-note" role="status">${rows.length} of ${countLabel(c.items.length,'record')}</p>
          <ol>${rows.map(r=>`<li>${badge(r.status)}
          ${identities[1-i]?.has(bothKey(r))?'<span class="la-both">On both lists</span>':''}
          <strong>${html(r.title)}</strong>${html(r.author)}
          ${r.portion?`<p>${html(r.portion)}</p>`:''}<p class="sg-locator">${c.region?source(r.evidence_url,r.locator):html(r.locator)}</p>
          ${access(r)}</li>`).join('')}</ol></section>`;
      }).join('');
    }
    pane.querySelector('#la-full').onclick=()=>{input.value=''; if(shared) shared.checked=false; draw();};
    input.oninput=draw;
    if(shared) shared.onchange=draw;
    draw();
  }
  function printableLists(data) {
    const {entries,programs,index}=collection(data);
    return `<section id="syllabi/regions"><h2>Regional program requirements</h2>
      <p>Catalog years and offerings can differ. A matching course can be an elective.</p>
      ${programs.map(p=>`<details><summary>${html(programLabel(p))}</summary>${programDetails(p,index,false)}</details>`).join('')}</section>
      <section id="syllabi/lists"><h2>Reading lists</h2>${entries.map(c=>
      `<details><summary>${html(entryLabel(c))}</summary>${listHead(c)}<ol>${c.items.map(r=>
       `<li>${html([r.status,r.author,r.title,r.portion,r.locator].filter(Boolean).join(' · '))}</li>`).join('')}</ol></details>`).join('')}</section>`;
  }

  let tables;
  let lastRoute = 'syllabi';
  let query = '';
  function matches(rows,query) {
    const terms = normalized(query).split(' ').filter(Boolean);
    return rows.filter(row => {
      const text = normalized([row.code,row.institution,row.title,row.teacher,row.program,row.term,
        row.readings,row.work,row.example,row.role,row.question,row.topic].join(' '));
      return terms.every(word => text.includes(word));
    });
  }
  const normalized = folded;

  function search(rows) {
    const input = document.querySelector('#sg-query');
    const update = () => {
      query = input.value;
      const hits = matches(rows,query);
      document.querySelector('#sg-count').textContent = hits.length + (hits.length===1?' course':' courses');
      document.querySelector('#sg-results').innerHTML = hits.length ? hits.map(row=>offering(row,!!query.trim())).join('') : '<p>Try another author, subject or college.</p>';
    };
    input.value = query;
    input.oninput = update;
    update();
  }

  async function show(section,left,right,token,edition) {
    if (edition) tables = edition;
    if (!tables) {
      content.innerHTML = '<p class="loading">Opening syllabi…</p>';
      try {
        tables = Object.fromEntries(await Promise.all(['syllabi','syllabus-topics','syllabus-paths'].map(fetchTable)));
      } catch {
        if (token === routeToken) content.innerHTML = '<p>Could not open syllabi. <button class="btn" data-action="retry">Retry</button></p>';
        return;
      }
    }
    if (token !== routeToken) return;
    const topics = tables['syllabus-topics'], rows = tables.syllabi;
    const page = section || 'lists';
    const regional=page==='regions';
    if ((regional || page==='lists') && !tables['arts-courses']) {
      content.innerHTML='<p class="loading">Opening reading lists…</p>';
      try {
        const rows=await Promise.all(listNames.map(fetchTable));
        Object.assign(tables,Object.fromEntries(rows));
      } catch {
        if (token===routeToken) content.innerHTML='<p>Could not open reading lists. <button class="btn" data-action="retry">Retry</button></p>';
        return;
      }
      if (token!==routeToken) return;
    }
    const topic = topics.find(t=>t.id===page);
    const menu = [{id:'lists',subject:'Reading lists'},{id:'regions',subject:'Regional studies'},...topics,{id:'all',subject:'Search guides'},{id:'pair',subject:'Compare guides'}];
    const defaults = topic || topics[0];
    const pair = page === 'pair' && [left,right].every(id => rows.some(row=>row.id === id))
      ? [left,right] : [defaults.left,defaults.right];
    const nav = menu.map(t => {
      const route = t.id === 'pair' ? 'pair/'+pair.join('/') : t.id;
      return `<a href="#syllabi/${route}" ${page===t.id?'aria-current="page"':''}>${html(t.subject)}</a>`;
    }).join('');
    let body;
    const loaded=(regional || page==='lists')?collection(tables):null;
    const catalog=regional?{...loaded,entries:loaded.entries.filter(c=>c.region)}:loaded;
    if (catalog) {
      returnPage=page;
      if (regional && pinned && !catalog.index.get(pinned)?.region) pinned='';
    }
    if (catalog) body=left?detailPage(catalog,left,right):listIndex(catalog,regional);
    else if (topic) body=topicPage(topic,tables,false,!!edition);
    else if (page==='all') body=`<h2>Find a syllabus</h2><label for="sg-query">College, book, course, teacher or assignment</label><input type="search" id="sg-query" placeholder="Try Homestead or Gilgamesh"><p id="sg-count" role="status"></p><div id="sg-results" class="sg-grid"></div>`;
    else if (page==='pair') body=pairPage(rows,left,right);
    else {
      const row=page==='course' && rows.find(r=>r.id===left);
      body=row ? `<p>${jump(row.topic,'← Back to the subject')}</p>${offering(row,true)}` : unavailable();
    }
    lastRoute=['syllabi',page,left,right].filter(Boolean).join('/');
    document.title=(topic?.subject || (regional?'Regional studies':'Liberal arts syllabi'))+' · Blackball';
    const masthead=catalog ? `<div class="sg-head"><h1>Liberal arts</h1><p>${countLabel(catalog.entries.reduce((n,c)=>n+c.items.length,0),'reading record')} · ${countLabel(catalog.entries.length,'list')}</p></div>` : mast(rows);
    content.innerHTML=`<div class="sg">${masthead}<nav class="sg-menu" aria-label="Syllabus subjects">${nav}</nav>${body}${catalog?"":scope(rows)}</div>`;
    if (catalog) left ? bindDetail(catalog,left,right) : bindIndex(catalog,regional);
    if (page==='all') search(rows);
    if (page==='pair') {
      content.querySelectorAll('.sg-pair select').forEach(select => {
        select.onchange = () => {
          const choices = [...content.querySelectorAll('.sg-pair select')].map(node => node.value);
          const hash = '#syllabi/pair/'+choices.join('/');
          try { history.replaceState(null,'',hash); }
          catch { location.hash = hash; return; }
          show('pair',choices[0],choices[1],token,edition);
          document.getElementById(select.id)?.focus({preventScroll:true});
        };
      });
    }
  }
  return {show, portableGuide, pairPage, matches, collection, filterLists, assignmentTable, listNames, examples:[...examples,...regionalExamples], backRoute:()=>lastRoute};
})();
if (typeof module !== 'undefined') module.exports = syllabusGuide;
