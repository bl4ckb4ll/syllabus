'use strict';

// Both the Reading Room and the printable edition render the same reviewed rows.
const syllabusGuide = (() => {
  const html = value => String(value).replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const source = (url, label) => !/^https:\/\//.test(url) ? html(label) : `<a target="_blank" rel="noopener noreferrer" href="${html(url)}">${html(label)} ↗</a>`;
  const jump = (route, label) => `<a href="#syllabi/${html(route)}">${html(label)}</a>`;
  const fields = [['example','In this section'], ['readings','Reading & materials'], ['work','Student work'],
    ['role','Place in the program'], ['question','A question from Blackball']];
  const heading = row => row.topic === 'degree' ? row.title : row.institution;
  const title = row => row.topic === 'degree' ? row.program : row.title;
  const syllabusLabel = row => ({summary:'Public syllabus', proposal:'Annotated proposal', syllabus:'Syllabus'})[row.kind];
  const ids = list => list.split(' ').filter(Boolean);

  function links(row) {
    return `<div class="sg-links">${source(row.syllabus_url, syllabusLabel(row))}
      ${row.extra_url ? source(row.extra_url, row.extra_label) : ''}
      ${source(row.role_url, 'Program context')}</div><p class="sg-locator">${html(row.locator)}</p>`;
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
    return `<div class="sg-head"><h1>Liberal arts syllabi</h1><p>${rows.length} course records · ${new Set(rows.map(r=>r.institution)).size} institutions</p></div>`;
  }

  function scope(rows) {
    const count = kind => rows.filter(r => r.kind === kind).length;
    return `<aside class="sg-scope"><b>About the selection</b>
      <p>Blackball reviewed ${count('syllabus')} course syllabi, ${count('summary')} public syllabus summaries and ${count('proposal')} annotated proposal. Each example belongs to its listed term. Program rules can change. The links give the source for each claim.</p>
      <p>The reading lists are selections. “Try it” and the questions are Blackball’s own. A syllabus describes planned work. It cannot tell us what students finished or what a degree did for their income.</p></aside>`;
  }

  function portableGuide(data) {
    const topics = data['syllabus-topics'];
    return `<div class="sg" id="contents">${mast(data.syllabi)}
      <nav class="sg-menu" aria-label="Contents">${topics.map(t=>jump(t.id,t.subject)).join('')}</nav>
      ${topics.map(t=>topicPage(t,data,true)).join('')}${scope(data.syllabi)}</div>`;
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
  const normalized = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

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
    const page = section || topics[0].id;
    const topic = topics.find(t=>t.id===page);
    const menu = [...topics,{id:'all',subject:'Search all'},{id:'pair',subject:'Compare two'}];
    const defaults = topic || topics[0];
    const pair = page === 'pair' && [left,right].every(id => rows.some(row=>row.id === id))
      ? [left,right] : [defaults.left,defaults.right];
    const nav = menu.map(t => {
      const route = t.id === 'pair' ? 'pair/'+pair.join('/') : t.id;
      return `<a href="#syllabi/${route}" ${page===t.id?'aria-current="page"':''}>${html(t.subject)}</a>`;
    }).join('');
    let body;
    if (topic) body=topicPage(topic,tables,false,!!edition);
    else if (page==='all') body=`<h2>Find a syllabus</h2><label for="sg-query">College, book, course, teacher or assignment</label><input type="search" id="sg-query" placeholder="Try Homestead or Gilgamesh"><p id="sg-count" role="status"></p><div id="sg-results" class="sg-grid"></div>`;
    else if (page==='pair') body=pairPage(rows,left,right);
    else {
      const row=page==='course' && rows.find(r=>r.id===left);
      body=row ? `<p>${jump(row.topic,'← Back to the subject')}</p>${offering(row,true)}` : unavailable();
    }
    lastRoute=['syllabi',page,left,right].filter(Boolean).join('/');
    document.title=(topic?.subject || 'Liberal arts syllabi')+' · Blackball';
    content.innerHTML=`<div class="sg">${mast(rows)}<nav class="sg-menu" aria-label="Syllabus subjects">${nav}</nav>${body}${scope(rows)}</div>`;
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
  return {show, portableGuide, pairPage, matches, backRoute:()=>lastRoute};
})();
if (typeof module !== 'undefined') module.exports = syllabusGuide;
