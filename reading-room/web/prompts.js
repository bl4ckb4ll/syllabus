'use strict';

const promptUI = (() => {
  const extent = {item:'Whole item or subpart', excerpt:'Excerpt', instruction:'Instruction', reference:'Textbook reference',
    criterion:'Grading criterion', description:'Description only', objective:'Learning objective'};
  let loading, courses;
  const guideIds=new Set();
  function courseTable() {
    return courses ||= fetchTable('prompt-courses').then(([,rows]) => rows)
      .catch(error => { courses = null; throw error; });
  }

  async function offer(course,token) {
    // The small crosswalk is optional on existing book and course pages.
    const rows = await courseTable().catch(() => []);
    if (token !== routeToken || !byId(rows,course)) return;
    content.querySelector('.subhead')?.insertAdjacentHTML('beforeend',
      '<p>'+link('Prompts for this course','prompts/course/'+course,'textlink')+'</p>');
  }

  async function offerGuides(token) {
    if (!content.querySelector('[data-prompt-guide]')) return;
    const available=new Set((await courseTable().catch(()=>[])).filter(c=>c.collection==='guide').map(c=>c.id));
    if (token!==routeToken) return;
    for (const id of available) guideIds.add(id);
    for (const holder of content.querySelectorAll('[data-prompt-guide]')) {
      const id=holder.dataset.promptGuide;
      if (available.has(id) && !holder.querySelector('a[href^="#prompts/"]')) holder.insertAdjacentHTML('beforeend',link('Assignment evidence','prompts/course/'+id));
    }
  }

  // Longest common subsequence on short transcriptions. Keep the original
  // whitespace when painting each side and compare punctuation and case.
  function highlight(first, second) {
    const tokenize = text => text.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu) || [];
    const a = tokenize(first), b = tokenize(second);
    const lengths = Array.from({length:a.length + 1}, () => new Uint16Array(b.length + 1));
    for (let i = a.length - 1; i >= 0; --i) {
      for (let j = b.length - 1; j >= 0; --j) {
        lengths[i][j] = a[i] === b[j] ? 1 + lengths[i+1][j+1] :
          Math.max(lengths[i+1][j], lengths[i][j+1]);
      }
    }
    const left = new Set(), right = new Set();
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { left.add(i++); right.add(j++); }
      else if (lengths[i+1][j] >= lengths[i][j+1]) ++i;
      else ++j;
    }
    function paint(text, keep) {
      let index = 0;
      return text.replace(/[\p{L}\p{M}\p{N}]+|[^\s]/gu, token => {
        const safe = esc(token);
        return keep.has(index++) ? safe : '<mark>'+safe+'</mark>';
      });
    }
    return [paint(first,left), paint(second,right)];
  }

  const portable = typeof promptEdition !== 'undefined';
  const choices = values => [...new Set(values.filter(Boolean))].sort().map(v=>[v,v]);
  const sourceNotes = () => `<details class="prompt-about"><summary>How to read these records</summary>
    <p>Only the large quoted text comes from the course document. Blackball wrote the headings, notes, comparisons and tags. Course staff are listed even when the writer of a particular question is unknown.</p>
    <p>A whole item can depend on a diagram, earlier passage or shared instructions. Study questions and exam pools show what students could prepare. An option need not have been chosen. These documents tell us what was asked. They cannot tell us what anyone learned.</p>
    <p>Selected passages only. Line breaks and typography may change, including mathematical symbols. Third-party material can carry separate restrictions.
    ${external('MIT OpenCourseWare','https://ocw.mit.edu/terms/','textlink')} ·
    ${external('CC BY-NC-SA 4.0','https://creativecommons.org/licenses/by-nc-sa/4.0/','textlink')} ·
    ${external('Open Yale Courses','https://oyc.yale.edu/terms','textlink')} ·
    ${external('CC BY-NC-SA 3.0','https://creativecommons.org/licenses/by-nc-sa/3.0/','textlink')}</p></details>`;

  function evidence(row) {
    if (row.kind === 'Study guide') return 'Exam preparation';
    if (row.extent === 'item' || row.extent === 'excerpt') return 'Questions and tasks';
    return extent[row.extent];
  }

  async function load() {
    const [courses, [,passages], [,calendar], [,docs], [,guides], [,pairs]] = await Promise.all([
      courseTable(),fetchTable('prompts'),fetchTable('prompt-schedule'),fetchTable('prompt-documents'),
      fetchTable('syllabi'),fetchTable('prompt-pairs')
    ]);
    const rows = passages.map(row => {
      const course = byId(courses,row.course);
      const guide = course.collection === 'guide' ? byId(guides,course.id) : null;
      const dates = calendar.find(item => item.prompt === row.id);
      const doc = byId(docs,row.document);
      const tags = row.demands.split('|').filter(Boolean);
      const group = evidence(row);
      const search = keyText([course.school,schoolName(course),course.code,course.title,course.instructor,
        course.term,course.discipline,course.level,row.kind,row.assignment,row.subject,row.wording,row.locator,
        extent[row.extent],group,row.demands,row.note,dates?.reading_or_topic,doc.access].join(' '));
      const related = pairs.find(p=>p.left===row.id || p.right===row.id);
      return {...row,course,guide,dates,doc,tags,group,search,related};
    });
    return {rows,docs,guides,pairs};
  }

  function timing(dates) {
    if (!dates) return '';
    return `<p class="small prompt-time">${external('On the schedule',dates.schedule_source,'textlink')} ·
      ${esc(dates.reading_or_topic)} · ${esc(dates.scheduled)}<br>
      ${external('Due',dates.deadline_source,'textlink')} · ${esc(dates.due)}</p>`;
  }

  function identity(doc) {
    return `<p>${esc(doc.access)}</p><p>${esc([doc.status,doc.date,doc.format,
      doc.bytes && doc.bytes+' bytes'].filter(Boolean).join(' · '))}</p>` +
      (doc.sha256 ? '<p>SHA-256 <code>'+esc(doc.sha256)+'</code></p>' : '<p>Document bytes unavailable on recheck.</p>');
  }

  function card(row, action, wording = esc(row.wording), paired = false) {
    const c = row.course;
    const reading = portable ? '' : row.guide ? link('Course guide','syllabi/course/'+c.id,'textlink') :
      c.collection === 'philosophy' ? link('Course readings','philosophy/'+c.id,'textlink') :
      row.work ? link(getBook(row.work).short,'book/'+row.work+'/'+c.id,'textlink') : '';
    const quoted = row.wording ? `<blockquote cite="${safeURL(row.source)}">${wording}</blockquote>` :
      '<p class="prompt-gap">Question text unavailable</p>';
    const warning = row.doc.status==='HTTP 403' ? ' · Recheck blocked' : '';
    return `<article class="prompt-card">
      <p class="overline">${esc(c.discipline)} · ${esc(row.kind)} · ${esc(extent[row.extent]+warning)}</p>
      <h3>${esc(row.subject)}</h3>
      <p class="small">${esc([c.school,c.code,c.term || 'Term unknown'].filter(Boolean).join(' · '))}<br>
        ${esc([c.instructor,c.level==='Unverified'?'Level unverified':c.level].filter(Boolean).join(' · '))}</p>
      ${quoted}
      ${row.note ? '<p class="prompt-note"><b>Blackball</b> · '+esc(row.note)+'</p>' : ''}
      ${row.tags.length ? '<div class="prompt-tags" aria-label="Blackball tags">'+row.tags.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>' : ''}
      <p class="small"><strong>${esc(row.assignment)}</strong> · ${esc(row.locator)}</p>
      ${timing(row.dates)}
      <details class="small prompt-evidence"><summary>Source, access and readings</summary>
        <p>${esc(c.title)}</p>${identity(row.doc)}
        <p>${external('Course level',c.level_source,'textlink')} ${esc(c.level_note)}</p>
        ${row.guide ? '<p><b>Course guide · readings</b> '+esc(row.guide.readings)+'</p>' : ''}
        ${c.context === row.source ? '' : external('Course context',c.context,'textlink')} ${reading}
      </details>
      <div class="actions">${action}${external('Original',row.source,'textlink')}
      ${link('Same course','prompts/course/'+c.id,'textlink')}</div>
      ${row.related && !paired ? '<p class="small prompt-time">'+link(row.related.label+' →','prompts/'+row.related.left+'/'+row.related.right,'textlink')+'</p>' : ''}
    </article>`;
  }

  function compare(left,right,pairs) {
    const preset = pairs.find(p=>[left.id,right.id].includes(p.left) && [left.id,right.id].includes(p.right));
    const canDiff = left.wording && right.wording;
    const pair = canDiff ? highlight(left.wording,right.wording) : [esc(left.wording),esc(right.wording)];
    const explanation = !canDiff ? 'At least one question is unavailable. Only the source descriptions can be compared.' :
      left.wording === right.wording ? 'Identical wording in the selected passages.' :
      'Highlights show differences in wording and punctuation. Spacing is ignored.';
    const shared = left.tags.filter(t=>right.tags.includes(t));
    const swap = link('Swap sides','prompts/'+right.id+'/'+left.id,'textlink');
    return `<div class="subhead"><p class="kicker">Prompt comparison</p><h1>${esc(preset?.label || 'Compare two assignments')}</h1>
      ${preset ? '<p class="sub">'+esc(preset.question)+'</p>' : ''}
      <p class="small prompt-count">${explanation}${shared.length ? ' Shared Blackball tags · '+esc(shared.join(', ')) : ''}</p>
      <div class="actions">${link('All prompts','prompts','textlink')}${swap}
      ${canDiff && left.wording!==right.wording ? '<button id="prompt-diff" class="btn smallbtn" aria-pressed="true">Hide highlights</button>':''}</div></div>
      <div class="prompt-pair">${[left,right].map((row,i) =>
        card(row,link('Keep this one','prompts/'+row.id,'btn smallbtn'),pair[i],true)).join('')}</div>${sourceNotes()}`;
  }

  function exportRows(matches) {
    const rows = matches.map(({course,doc,dates,guide,tags,group,search,related,...row})=>({
      ...row,course:course.id,school:course.school,code:course.code,title:course.title,instructor:course.instructor,
      term:course.term,discipline:course.discipline,level:course.level,context:course.context,
      level_source:course.level_source,level_note:course.level_note,
      evidence:group,status:doc.status,checked:doc.date,sha256:doc.sha256,access:doc.access,
      reading:dates?.reading_or_topic || '',scheduled:dates?.scheduled || '',due:dates?.due || '',
      schedule_source:dates?.schedule_source || '',deadline_source:dates?.deadline_source || ''
    }));
    if (!rows.length) return '';
    return [Object.keys(rows[0]),...rows.map(Object.values)].map(cells=>cells.join('\t')).join('\n')+'\n';
  }

  function guideList({guides,docs,rows}) {
    return `<div class="subhead"><p class="kicker">Source review · 25 December 2026</p>
      <h1>The ${guides.length} starting guides</h1><p class="sub">A public course page may give a topic, a schedule or a grade breakdown without the actual question. Counts refer to selected records, including companion sheets.</p>
      ${link('All prompts','prompts','textlink')}</div>`+guides.map(g=>{
        const doc = docs.find(d=>d.url===g.syllabus_url);
        const found = rows.filter(r=>r.guide===g);
        const tasks = found.filter(r=>r.group==='Questions and tasks');
        return `<section class="prompt-guide"><div><p class="overline">${esc(g.institution)} · ${esc(g.term)} · ${esc(g.kind)}</p>
          <h3>${esc(g.code+' · '+g.title)}</h3><p class="small">${esc(g.teacher)}</p></div>
          <div>${found.length ? link(found.length+' records · '+tasks.length+' questions or tasks','prompts/course/'+g.id,'textlink') :
          esc(g.id==='washington'?'Catalog only on recheck':g.kind==='proposal'?'Adoption unknown':g.kind==='summary'?'Summary only':'No passage selected')}
          <details class="small prompt-evidence"><summary>Document and access</summary>${identity(doc)}</details>
          ${external('Source',g.syllabus_url,'textlink')}</div></section>`;
      }).join('');
  }

  function browse(rows,first,course,pairs) {
    const examples = pairs.map(p=>link(p.label,'prompts/'+p.left+'/'+p.right,'btn smallbtn'));
    const schools = choices(rows.map(row=>row.course.school));
    const menus = [
      ['discipline','Subject','All subjects',r=>r.course.discipline],
      ['demand','Intellectual work','Any task',r=>r.tags],
      ['evidence','Evidence type','All evidence',r=>r.group],
      ['extent','Passage extent','Any extent',r=>extent[r.extent]],
      ['kind','Assignment type','All types',r=>r.kind],
      ['level','Course level','All levels',r=>r.course.level],
      ['school','School','All schools',r=>r.course.school],
      ['status','Source check','Any source status',r=>r.doc.status]
    ];
    content.innerHTML = `<div class="subhead prompt-heading"><p class="kicker">Reading room · ${course ? esc(course.code) : schools.length+' schools'}</p>
      <h1>${course ? esc(course.title) : first ? 'Choose a second passage' : 'What did the instructor ask?'}</h1>
      ${course ? link('All prompts','prompts','textlink') : first ? card(first,link('Clear selection','prompts','btn smallbtn')) :
        `<p class="sub">Compare two passages from the original assignments. Filter by the work students have to do or see how an instructor awards credit.</p>
        <div class="actions prompt-examples">${examples.slice(0,5).join('')}</div>
        <details class="small prompt-about"><summary>More comparisons · ${examples.length-5}</summary><div class="actions">${examples.slice(5).join('')}</div></details>
        ${sourceNotes()}`}
      </div>
      <div class="filters prompt-filters">
        <label class="searchbox"><span class="sr-only">Search prompts, topics or instructors</span>
          <input id="prompt-query" type="search" placeholder="Topic, phrase or instructor"></label>
        ${menus.map(([id,label,all,get])=>select('prompt-'+id,label,[['',all],...choices(rows.flatMap(get))],'')).join('')}
      </div>
      <div class="actions prompt-tools"><p class="small prompt-count" role="status"></p>
        <button id="prompt-reset" class="btn smallbtn">Reset</button>
        <button id="prompt-export" class="btn smallbtn">Save matches · TSV</button>
        ${link('Check the course guides','prompts/guides','textlink')}</div>
      <div class="prompt-list"></div>
      <button class="btn" id="prompt-more" hidden>Show more</button>
      ${portable?'':'<div class="source-nav prompt-files">'+['prompts','prompt-courses','prompt-schedule','prompt-documents','prompt-pairs'].map(name =>
        '<a href="data/'+name+'.tsv" download>'+name+'.tsv</a>').join(' ')+'</div>'}`;
    const control = id=>document.getElementById('prompt-'+id);
    const query=control('query'), more=control('more'), save=control('export');
    let matches, limit;
    const list=content.querySelector('.prompt-list');
    function draw(){
      const selected = matches.slice(0,limit);
      content.querySelector('.prompt-count').textContent = matches.length ?
        selected.length+' of '+matches.length+' records · '+new Set(matches.map(r=>r.course.id)).size+' courses' :
        'No matching passages. Try another search or clear a filter.';
      list.innerHTML = selected.map(row =>
        card(row,link(first ? 'Compare these two' : 'Compare','prompts/'+(first ? first.id+'/' : '')+row.id,'btn smallbtn'))).join('');
      more.hidden=limit>=matches.length;
      save.disabled=!matches.length;
    }
    function refresh() {
      const terms = keyText(query.value).split(' ');
      const checks=menus.map(([id,,,get])=>[control(id).value,get]).filter(([value])=>value);
      matches=rows.filter(row=>row!==first && terms.every(term=>row.search.includes(term)) &&
        checks.every(([value,get])=>[get(row)].flat().includes(value)));
      limit=12;
      draw();
    }
    query.addEventListener('input',refresh);
    for (const [id] of menus) control(id).addEventListener('change',refresh);
    more.addEventListener('click',()=>{limit+=24;draw();});
    control('reset').addEventListener('click',()=>{
      query.value='';
      for(const [id] of menus) control(id).value='';
      refresh();
    });
    save.addEventListener('click',()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([exportRows(matches)],{type:'text/tab-separated-values;charset=utf-8'}));
      a.download='Blackball-assignments.tsv';
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    });
    refresh();
  }

  async function show(id,other,token) {
    document.title = 'Prompts · Blackball';
    content.innerHTML = '<p class="loading">Opening prompts…</p>';
    let data;
    try { data = await (loading ||= load()); }
    catch (error) {
      loading = null;
      if (token === routeToken) content.innerHTML =
        '<p>Could not load the prompt tables.</p><button class="btn" data-action="retry">Try again</button>';
      console.error(error);
      return;
    }
    if (token !== routeToken) return;
    const {rows,pairs}=data;
    if (id==='guides') { content.innerHTML=guideList(data); return; }
    if (id === 'course') {
      const matches = rows.filter(row=>row.course.id === other);
      if (matches.length) return browse(matches,null,matches[0].course,pairs);
    }
    const first = byId(rows,id), second = byId(rows,other);
    if ((id && !first) || (other && (!second || second === first))) {
      content.innerHTML = '<p class="empty">This comparison needs two different entries. '+
        link('Browse prompts','prompts','textlink')+'</p>';
    } else if (second) {
      content.innerHTML = compare(first,second,pairs);
      const button = document.getElementById('prompt-diff');
      button?.addEventListener('click',()=>{
        const off = content.querySelector('.prompt-pair').classList.toggle('prompt-plain');
        button.textContent=off?'Show highlights':'Hide highlights';
        button.setAttribute('aria-pressed',String(!off));
      });
    } else browse(rows,first,null,pairs);
  }
  return {show,highlight,offer,offerGuides,hasGuide:id=>guideIds.has(id),load,exportRows};
})();
