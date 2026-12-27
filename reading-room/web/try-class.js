'use strict';

const classroom = (() => {
  const get = selector => content.querySelector(selector);
  const join = items => items.filter(Boolean).map(esc).join(' · ');
  const source = (title,url) => url ? external(title+' ↗',url,'tc-link') : '';
  const find = value => 'browse/'+encodeURIComponent(value);
  const go = (label,route) => link(label,route,'tc-link');
  const nav = (label,route) => link(label,route,'tc-button');
  const notes = new Map();
  let featured, complete, searchData;
  function load(names) {
    return Promise.all(names.map(fetchTable)).then(pairs=>{
      const data = Object.fromEntries(pairs);
      return name=>data[name];
    });
  }
  async function catalog(extended) {
    featured ||= load(seminarTables).then(seminarIndex);
    if (!extended) return featured;
    complete ||= Promise.all([featured,load(courseTables)]).then(([index,rows])=>addCourseLists(index,rows));
    return complete;
  }
  const mast = c => `<div class="tc-caption">${join([c.school,c.term])}</div>
    <h2>${link(c.title,'course/'+c.id)}</h2>
    <p class="tc-by">${join([c.code])}${c.code && c.instructor ? ' · ' : ''}${c.instructor ? go(c.instructor,find(c.instructor)) : ''}</p>`;
  const actions = c => `<div class="tc-actions">
    ${source(c.starter?'Syllabus':'Course source',c.source)}
    ${c.schedule!==c.source?source('Schedule',c.schedule):''}
    ${source('Course site',c.context)}
    ${c.historyPath?go('History reading list','degree-path/'+c.historyPath):''}
    ${go('More from '+c.school,find(c.school))}</div>`;

  // Two independently movable halves. The cut passes through the center.
  function bagel() {
    function half(flip) {
      let seeds = '';
      for(let i=0;i<86;i++) {
        const angle = (i*1.94161 + (flip ? 1 : 0)) % 3.02 + .06;
        const radius = 49 + (i*27.483 + (flip?15:0))%53;
        const x = (Math.sin(angle)*radius).toFixed(1);
        const y = (Math.cos(angle)*radius).toFixed(1);
        seeds += `<ellipse transform="translate(${x} ${y}) rotate(${(i*43)%175})" rx="${i%4?3.6:2.6}" ry="1.45" fill="${['#56352a','#8e4420','#fff3c6','#fff3c6','#fce2a4'][i%5]}"/>`;
      }
      const shape = 'M0-116 C67-116 119-61 116 3 S72 117 0 116 L0 36 C24 37 36 22 36-1 S20-35 0-36Z';
      return `<g class="tc-half ${flip?'tc-left':'tc-right'}"><g transform="scale(${flip?-1:1} 1)">
        <path d="${shape}" fill="#1b211c" transform="translate(0 9)"/>
        <path d="${shape}" fill="#bd652c" stroke="#2d2119" stroke-width="3"/>
        <path d="M0-112C60-112 112-62 111-3S69 103 0 105V45C31 42 43 21 42-4S18-43 0-43Z" fill="#eca04b"/>
        <path d="M0-99C49-99 91-60 94-20 M65 40Q54 69 16 75" fill="none" stroke="#ffc875" stroke-width="14" stroke-linecap="round"/>
        ${seeds}</g></g>`;
    }
    return `<button class="tc-illustration" type="button" aria-pressed="false">
      <svg aria-hidden="true" viewBox="0 0 440 310" width="440" height="310">
        <circle cx="220" cy="155" r="151" fill="#d2debd"/>
        <circle cx="220" cy="155" r="137" fill="none" stroke="#708a6e" stroke-width="1.6"/>
        <circle cx="220" cy="155" r="131" fill="none" stroke="#8da587"/>
        <g transform="translate(220 150) rotate(15)">${half(true)}${half(false)}
        <path d="M0-135V137" stroke="#253b32" stroke-width="1.8" stroke-dasharray="5 5"/></g>
      </svg><span>Cut the bagel</span></button>`;
  }

  function starterLink(s) {
    return `<a class="tc-choice" href="#try/${s.id}"><span class="tc-caption">${join([s.subject,s.course.school])}</span>
      <strong>${esc(s.headline)}</strong><span class="tc-next">Try this question &nbsp;→</span></a>`;
  }
  function home(index) {
    const [lead,...rest] = index.starters;
    document.title = 'Try a college class · Blackball';
    return `<section class="tc-intro">
      <div><p class="overline">Try a class &nbsp; / &nbsp; ${esc(lead.subject)}</p>
      <h1>${esc(lead.headline)}</h1>
      <p class="tc-lede">${esc(lead.start)}</p>
      <div class="tc-actions">${nav('See the paper topic  →','try/'+lead.id)}
      ${go('Pick another question','questions')}</div>
      <p class="tc-meta">Blackball warm-up for ${esc(lead.course.instructor)}’s class at ${esc(lead.course.school)}</p></div>
      ${bagel()}</section>
      <div class="tc-row"><h2>What would you rather try?</h2>${go('All '+index.starters.length+' classes →','questions')}</div>
      <section class="tc-shorts">${rest.slice(0,3).map(starterLink).join('')}</section>
      <div class="tc-row tc-end">${go('Find a book, professor or college →','browse')}
      ${go('Compare two papers on Gilgamesh →','pair/reed-hum-2025-one-1/reed-hum-2026-one-1')}</div>`;
  }
  function starters(index,subject) {
    const matches = index.starters.filter(s=>!subject || s.subject===subject);
    return `<div class="tc-heading"><h1>Pick a question</h1><p>Try it now, then see what students were asked to turn in. The opening questions are ours.</p></div>
      <div class="tc-filters">${['',...new Set(index.starters.map(s=>s.subject))].map(s=>
        link(s||'All subjects',s?'questions/'+encodeURIComponent(s):'questions',s===subject?'tc-active':'')).join('')}</div>
      <section class="tc-shorts">${matches.map(starterLink).join('')||go('Show all subjects','questions')}</section>`;
  }
  function reading(r) {
    return `<li><strong>${esc(r.title)}</strong>${r.author?' · '+esc(r.author):''}
      <p class="tc-meta">${join([r.status,r.when])} ${source('Source',r.source)}</p></li>`;
  }
  function question(q) {
    const quotes = [...new Set([q.excerpt,q.passage?.excerpt].filter(Boolean))];
    return `<section class="tc-task" data-task="${esc(q.id)}">
      ${q.option?`<h3>${/^[0-9A-Z](?:\d+)?(?: ·|$)/.test(q.option)?"Option ":""}${esc(q.option)}</h3>`:''}
      <p>${esc(q.text)}</p>
      ${quotes.map(t=>`<blockquote><span>Original wording · excerpt</span>${esc(t)}</blockquote>`).join('')}
      ${q.refs?.length?`<div class="tc-refs"><b>${esc(basisNames[q.basis])}</b><ul>${q.refs.map(reading).join('')}</ul></div>`:''}
      <div class="tc-actions">${source('Original directions',q.source)}${go('Compare','pair/'+q.id)}
      ${location.hash==='#question/'+q.id?'':go('Open on its own','question/'+q.id)}</div></section>`;
  }
  function assignment(a,selected,heading=true) {
    return `<div class="tc-brief">
      <p class="tc-caption">${esc(a.kind || 'Assignment')}</p>
      ${heading?'<h3>'+esc(a.label)+'</h3>':''}
      <p class="tc-facts">${join([a.length,a.when])}</p>
      <p>${esc(a.instructions)}</p>
      <p class="tc-meta">${esc(a.locator)} ${source('Schedule',a.scheduleSource)} ${source('Deadline',a.deadlineSource)}</p>
      ${!a.kind?'<p class="tc-meta">Blackball summary of the directions</p>':''}
      ${(selected?[selected]:a.questions).map(question).join('')}
    </div>`;
  }
  function tryIt(index,entry,warmup) {
    const {course:c,assignment:a,question:q} = entry;
    const s = c.starter;
    const next = index.starters[(index.starters.indexOf(entry)+1)%index.starters.length];
    document.title = (warmup?s.headline:a.label)+' · Blackball';
    return `<div class="tc-row tc-trail">${go('← All questions','questions')} ${go('Find a course','browse')}</div>
    <div class="tc-layout"><section>
      ${warmup ? `<p class="overline">Blackball warm-up · ${esc(s.subject)}</p>
      <h1>${esc(s.headline)}</h1><p class="tc-lede">${esc(s.start)}</p>
      <details class="tc-note" ${notes.has(q.id)?'open':''}><summary>Try writing a first sentence</summary>
      <label for="tc-thought">Your notes stay in this tab until you refresh or close it.</label>
      <textarea autocomplete="off" id="tc-thought" rows="3" data-question="${q.id}">${esc(notes.get(q.id))}</textarea></details>
      <p class="tc-lede">${esc(s.focus)}</p>`:`<h1>${esc(a.label)}</h1>`}
      ${assignment(a,q,warmup)}
      ${c.id.startsWith('reed-hum-') && a.label==='Paper 1'?go('Compare both years of Gilgamesh →','pair/reed-hum-2025-one-1/reed-hum-2026-one-1'):''}
    </section><aside>${mast(c)}${actions(c)}
      ${nav('See the whole course →','course/'+c.id+'/'+q.id)}
      ${warmup?`<div class="tc-more"><h3>Try another class</h3>${starterLink(next)}</div>`:''}</aside></div>`;
  }
  function coursePage(c,selected) {
    document.title = c.title+' · '+c.school+' · Blackball';
    const tasks = c.assignments;
    const chosen = tasks.find(a=>a.questions.some(q=>q.id===selected)) ||
      tasks.find(a=>a.questions.some(q=>q.id===c.starter?.id)) || tasks[0];
    const schedule = c.calendar || c.readings;
    return `<div class="tc-row tc-trail">${go('← Find a course','browse')} ${go('Compare classes','pair/'+c.id)}</div>
      <div class="tc-heading"><p class="overline">${join([c.school,c.term])}</p><h1>${esc(c.title)}</h1>
      <p>${esc(c.code)} ${c.instructor?go(c.instructor,find(c.instructor)):''}</p>${actions(c)}</div>
      ${c.starter?`<a href="#try/${c.starter.id}" class="tc-band"><span>Try it</span>${esc(c.starter.headline)} →</a>`:''}
      <div class="tc-layout ${tasks.length?'':'tc-reading-only'}">
      <section><h2>${c.starter?'What would I turn in?':'Assignments and course notes'}</h2>
        ${tasks.length?tasks.map(a=>`<details class="tc-group" ${a===chosen?'open':''}>
          <summary>${esc(a.label)}${a.questions.length>1?' · '+a.questions.length+' topics':''}</summary>
          ${assignment(a,null,false)}</details>`).join(''):'<p>We have no assignment directions for this class yet.</p>'}
      </section><section><h2>What would I read?</h2>
      ${schedule.length?`<p class="tc-meta">Selected entries. A book on the schedule may be optional.</p>
        <ul class="tc-reading">${schedule.map(reading).join('')}</ul>`:'<p>We have no separate reading list for this class yet.</p>'}
      </section></div>
      ${c.notes?`<details class="tc-group"><summary>About these sources</summary><p>${esc(c.notes)}</p></details>`:''}`;
  }
  const normalize = value=>String(value).normalize('NFKD').replace(/\p{M}/gu,'')
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const terms = query=>normalize(query).split(' ').filter(Boolean);
  const includes = (words,parts)=>parts.every(term=>words.includes(term));
  function indexCourse(c) {
    const who = normalize([c.title,c.school,c.instructor,c.code,c.term,c.starter?.subject,c.collection,c.subject].join(' '));
    const books = [...c.readings,...(c.calendar||[])].map(r=>r.title+' '+r.author).join(' ');
    const tasks = c.assignments.map(a=>[a.label,a.instructions,...a.questions.map(q=>q.text+' '+q.excerpt+' '+(q.passage?.excerpt||''))].join(' ')).join(' ');
    return {c,who,words:who+' '+normalize([c.starter?.headline,books,tasks].join(' '))};
  }
  function browse(query,choose) {
    return `<div class="tc-heading"><p class="overline">Reading Room</p>
      <h1>${choose?'Choose another class':'Find a course'}</h1>
      <p>Search for a book, an idea, a professor or a college. These are selected classes from particular years.</p></div>
      <div class="tc-search"><label for="tc-query">Search all courses</label>
      <input type="search" id="tc-query" autocomplete="off" placeholder="Try Gilgamesh, Megan Wallace or Reed" value="${esc(query)}">
      <label><input type="checkbox" id="tc-tasks"> With assignment details</label></div>
      <div class="tc-filters">${['Gilgamesh','Stacie Cassarino','Reed College','Megan Wallace','Descartes'].map(v=>link(v,find(v)+(choose?'/'+choose:''))).join('')}</div>
      <p role="status" class="tc-meta" id="tc-count"></p><div id="tc-results"></div>`;
  }
  function bindSearch(index,choose) {
    searchData ||= [...index.courses.values()].map(indexCourse);
    const field = get('#tc-query'), check = get('#tc-tasks'), results = get('#tc-results');
    let limit = 15;
    function refresh(more=false,restore=false) {
      if (!more && !restore) limit = 15;
      const parts = terms(field.value);
      const matches = searchData.filter(({c,words})=>c.id!==choose &&
        (!check.checked || c.assignments.length) && includes(words,parts));
      function rank({c,who}) {
        return (includes(who,parts)?4:0) + (c.starter?2:c.assignments.length?1:0);
      }
      matches.sort((a,b)=>rank(b)-rank(a));
      get('#tc-count').textContent = matches.length?matches.length.toLocaleString('en-US')+
        (matches.length===1?' course':' courses')+(check.checked?' with assignment details':' · Some classes have only a reading list.'):
        'No matches in this collection. Try a last name or a shorter title.';
      results.innerHTML = matches.slice(0,limit).map(({c,who})=>{
        const relevant = parts.filter(p=>!who.includes(p));
        const match = text=>relevant.length && includes(normalize(text),relevant);
        const onList = r=>match(r.title+' '+r.author);
        const items = c.assignments.flatMap(a=>a.questions);
        const q = items.find(q=>match([q.text,q.excerpt,q.passage?.excerpt].join(' '))) ||
          items.find(q=>q.refs?.some(onList));
        const book = [...c.readings,...(c.calendar||[])].find(onList);
        const prompt = q ? go(q.text,'question/'+q.id) : c.starter ? go(c.starter.headline,'try/'+c.starter.id) : '';
        return `<article class="tc-result"><div>${mast(c)}
          ${book?`<p class="tc-book">${join([book.author,book.title])}</p>`:''}${prompt}
          </div><div class="tc-opts">
          ${choose?nav('Compare these classes','pair/'+choose+'/'+c.id):go('Open course →','course/'+c.id+(q?'/'+q.id:''))}
          ${choose?'':go('Compare','pair/'+c.id)}
          </div></article>`;
      }).join('')+(matches.length>limit?'<button type="button" class="tc-button" id="tc-next">Show more courses</button>':'');
      const next = get('#tc-next');
      if(next) next.addEventListener('click',()=>{limit+=15;refresh(true);});
      if(more) results.querySelectorAll('article h2 a')[limit-15].focus();
    }
    field.addEventListener('input',()=>refresh());
    check.addEventListener('change',()=>refresh());
    const prior = history.state;
    if(prior?.browse===location.hash) {
      field.value = prior.query;
      check.checked = prior.tasks;
      limit = prior.limit;
    }
    // Preserve a local search on Back. Never put private writing in the URL.
    results.addEventListener('click',event=>{
      if (event.target.closest('a')) history.replaceState({browse:location.hash,query:field.value,tasks:check.checked,limit},'');
    });
    refresh(false,true);
  }

  function courseCompare(c,other) {
    const theirs = new Set((other?.calendar||other?.readings)?.map(r=>normalize(r.title))||[]);
    return `<section>${mast(c)}${actions(c)}
      ${c.assignments.length?`<h3>Assignments and directions</h3>${c.assignments.map(a=>
        `<details class="tc-group"><summary>${join([a.label,a.length])}</summary>${assignment(a,null,false)}</details>`).join('')}`:'<p>No assignment details collected.</p>'}
      <h3>Readings</h3><ul class="tc-reading">${(c.calendar||c.readings).map(r=>
        reading(theirs.has(normalize(r.title))?{...r,status:joinStatus(r.status)}:r)).join('')||'<li>No separate list collected.</li>'}</ul></section>`;
  }
  const joinStatus = status=>['Matching title',status].filter(Boolean).join(' · ');
  function comparisons(index,left,right) {
    const pairs = index.pairs;
    document.title = 'Compare classes · Blackball';
    if (!left) return `<div class="tc-heading"><h1>Compare assignments</h1>
      <p>See what changes when two classes read the same book or answer a similar question.</p>
      <div class="tc-actions">${go('Choose my own courses','browse')}${go('Compare History reading lists','degree-path/compare')}</div></div>
      <div class="tc-shorts">${pairs.map(p=>`<a class="tc-choice" href="#pair/${p.left}/${p.right}">
        <strong>${esc(p.label)}</strong><p>${esc(p.question)}</p><span class="tc-next">Compare →</span></a>`).join('')}</div>`;
    const c = index.courses.get(left);
    if (c) {
      const d = index.courses.get(right);
      if (!d) return `<div class="tc-trail">Comparing with ${join([c.school,c.title,c.term])}</div>` + browse('',c.id);
      return `<div class="tc-heading"><h1>Two classes, side by side</h1>
        <p>Matching titles can refer to different editions. Compare the assigned pages.</p>
        <div class="tc-actions">${go('Change first class','pair/'+d.id)}${go('Change second class','pair/'+c.id)}</div></div>
        <div class="tc-layout tc-pair">${courseCompare(c,d)}${courseCompare(d,c)}</div>`;
    }
    const one = index.questions.get(left), two = index.questions.get(right);
    if (!one) return missing;
    const p = pairs.find(p=>p.left===left && p.right===right);
    const paper = e=>`<section>${mast(e.course)}${assignment(e.assignment,e.question)}</section>`;
    return `<div class="tc-heading"><p class="overline">${go('← Compare assignments','pair')}</p>
      <h1>${esc(p?.label || (two?'Two assignments':'Choose a second item'))}</h1>
      <p>${esc(p?.question)}</p></div>
      <div class="tc-layout tc-pair">${paper(one)}${two?paper(two):''}</div>
      <div class="tc-picker"><label for="tc-choose">${two?'Change the second item':'Find another question, exam or grading rule'}</label>
      <input id="tc-choose" type="search" placeholder="Try a name or a book"><div id="tc-options"></div></div>`;
  }
  function bindPicker(index,left) {
    const field = get('#tc-choose');
    function refresh() {
      const parts = terms(field.value);
      const options = [...index.questions].filter(([id,{course:c,assignment:a,question:q}])=>
        id===q.id && q!==index.questions.get(left)?.question && includes(normalize([c.code,c.school,c.title,c.term,c.instructor,a.label,
          q.text,q.excerpt,...(q.refs||[]).map(r=>r.title)].join(' ')),parts));
      get('#tc-options').innerHTML = options.map(([id,{course:c,assignment:a,question:q}])=>
        `<a href="#pair/${left}/${id}"><small>${join([c.school,c.term,c.code,a.label])}</small>${esc(q.text)}</a>`).join('') ||
        '<p>No matching items. Try a shorter search.</p>';
    }
    field.addEventListener('input',refresh);
    refresh();
  }

  const missing = '<h1>We couldn’t find that class.</h1><a href="#browse">Browse the collection</a>';
  function mount(index,page,id,second) {
    document.title = 'Try a class · Blackball';
    const c = index.courses.get(id);
    const s = index.starters.find(row=>row.id===id);
    let term = '';
    try { term = decodeURIComponent(id); } catch { term = id; }
    const q = index.questions.get(id);
    let body = missing;
    if (page==='try') body = id ? (s?tryIt(index,s,true):missing) : home(index);
    if (page==='questions') body = starters(index,term);
    if (page==='question' && q) body = tryIt(index,q,false);
    if (page==='course' && c) body = coursePage(c,second);
    if (page==='browse') { document.title = 'Find a course · Blackball'; body = browse(term,index.courses.has(second)?second:''); }
    if (page==='pair') body = comparisons(index,id,second);
    content.innerHTML = `<div class="tc">${body}</div>`;
    if (body!==missing && location.protocol!=='file:' && ['try','question','course','pair'].includes(page) && id && (page!=='pair'||second)) {
      const copy = document.createElement('button');
      copy.className = 'textlink tc-link';
      copy.type = 'button';
      copy.textContent = page==='pair'?'Copy comparison link':page==='course'?'Copy course link':'Copy question link';
      copy.addEventListener('click',async()=>{
        const address = location.href;
        try {
          await navigator.clipboard.writeText(address);
          copy.textContent = 'Link copied';
        } catch { window.prompt('Copy this link',address); }
      });
      (get('.tc-trail') || get('.tc-heading')).append(copy);
    }
    const cut = get('.tc-illustration');
    if (cut) cut.addEventListener('click',()=>{
      const split = cut.getAttribute('aria-pressed')!=='true';
      cut.setAttribute('aria-pressed',String(split));
      cut.querySelector('span').textContent = split?'Put it back together':'Cut the bagel';
    });
    const field = get('#tc-thought');
    if (field) field.addEventListener('input',()=>notes.set(field.dataset.question,field.value));
    if (get('#tc-query')) bindSearch(index,page==='pair'?id:index.courses.has(second)?second:'');
    if (get('#tc-choose')) bindPicker(index,id);
  }
  async function show(page,id='',second='',token) {
    const extended = !['try','questions'].includes(page);
    if (extended && !complete) content.innerHTML = '<p role="status">Opening the course lists…</p>';
    try {
      const index = await catalog(extended);
      if (token===routeToken) mount(index,page,id,second);
    } catch(error) {
      if (token!==routeToken) return;
      complete = featured = searchData = undefined;
      console.error(error);
      content.innerHTML = '<p>The course lists could not be opened. <a href="#try">Return to the first question</a>.</p>';
    }
  }
  return {show,pages:['try','questions','course','question','browse','pair']};
})();
