'use strict';

const promptUI = (() => {
  const extent = {item:'Whole item', excerpt:'Excerpt', instruction:'Instruction', reference:'Textbook reference'};
  let loading, courses;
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

  async function load() {
    const [courses, [,passages], [,calendar]] = await Promise.all([
      courseTable(),fetchTable('prompts'),fetchTable('prompt-schedule')
    ]);
    return passages.map(row => {
      const course = byId(courses,row.course);
      const dates = calendar.find(item => item.prompt === row.id);
      const search = keyText([course.school,schoolName(course),course.code,course.title,course.instructor,
        course.term,row.kind,row.assignment,row.subject,row.wording,row.locator,extent[row.extent]].join(' '));
      return {...row, course, dates, search};
    });
  }

  function timing(dates) {
    if (!dates) return '';
    return `<p class="small prompt-time">${external('On the schedule',dates.schedule_source,'textlink')} ·
      ${esc(dates.reading_or_topic)} · ${esc(dates.scheduled)}<br>
      ${external('Due',dates.deadline_source,'textlink')} · ${esc(dates.due)}</p>`;
  }

  function card(row, action, wording = esc(row.wording)) {
    const c = row.course;
    const reading = c.collection === 'philosophy' ? link('Course readings','philosophy/'+c.id,'textlink') :
      row.work ? link(getBook(row.work).short,'book/'+row.work+'/'+c.id,'textlink') : '';
    return `<article class="prompt-card">
      <p class="overline">${esc(c.school)} · ${esc(c.term || 'Term unknown')}</p>
      <h3>${esc(row.subject)}</h3>
      <p class="small">${esc([c.code,c.title,c.instructor].filter(Boolean).join(' · '))}</p>
      <blockquote cite="${safeURL(row.source)}">${wording}</blockquote>
      <p class="small"><strong>${esc(row.assignment)} · ${esc(extent[row.extent])}</strong><br>${esc(row.locator)}</p>
      ${timing(row.dates)}
      <div class="actions">${action}${external('Original',row.source,'textlink')}
        ${c.context === row.source ? '' : external('Course context',c.context,'textlink')}${reading}</div>
    </article>`;
  }

  function compare(left,right) {
    const pair = highlight(left.wording,right.wording);
    const explanation = left.wording === right.wording ? 'Identical wording in the selected passages.' :
      'Highlights show differences in wording and punctuation. Spacing is ignored.';
    const swap = link('Swap sides','prompts/'+right.id+'/'+left.id,'textlink');
    return `<div class="subhead"><p class="kicker">Prompt comparison</p><h1>Compare the wording</h1>
      <p class="sub">${explanation} Check the originals for surrounding instructions.</p>
      <div class="actions">${link('All prompts','prompts','textlink')}${swap}</div></div>
      <div class="prompt-pair">${[left,right].map((row,i) =>
        card(row,link('Keep this one','prompts/'+row.id,'btn smallbtn'),pair[i])).join('')}</div>`;
  }

  function browse(rows,first,course) {
    const choices = values => [...new Set(values)].sort().map(v=>[v,v]);
    const schools = choices(rows.map(row=>row.course.school));
    const kinds = choices(rows.map(row=>row.kind));
    const examples = [
      ['Mill · quiz and paper','mill-quiz/mill-paper'],
      ['De Anza · first and final papers','deanza-first/deanza-final'],
      ['Truth tables · Princeton and MIT','princeton-truth/logic-3'],
      ['Buffalo · 2009 and 2010','buffalo-2009/buffalo-2010']
    ];
    content.innerHTML = `<div class="subhead"><p class="kicker">Reading room · ${course ? esc(course.code) : schools.length+' schools'}</p>
      <h1>${course ? esc(course.title) : first ? 'Choose a second passage' : 'Essay prompts and problem sets'}</h1>
      ${course ? link('All prompts','prompts','textlink') : first ? card(first,link('Clear selection','prompts','btn smallbtn')) :
        `<p class="sub">Read the words students saw. Select two passages to compare, or open the original for the full assignment.</p>
        <div class="actions">${examples.map(([label,pair])=>link(label,'prompts/'+pair,'btn smallbtn')).join('')}</div>`}
      </div>
      <div class="filters prompt-filters">
        <label class="searchbox"><span class="sr-only">Search prompts, topics or instructors</span>
          <input id="prompt-query" type="search" placeholder="Wording, topic or instructor"></label>
        ${select('prompt-school','School',[['','All schools'],...schools],'')}
        ${select('prompt-kind','Assignment type',[['','All types'],...kinds],'')}
      </div>
      <p class="small prompt-count" role="status"></p>
      <div class="prompt-list"></div>
      <div class="source-nav">${['prompts','prompt-courses','prompt-schedule'].map(name =>
        '<a href="data/'+name+'.tsv" download>'+name+'.tsv</a>').join(' ')}</div>`;
    const query = document.getElementById('prompt-query');
    const school = document.getElementById('prompt-school');
    const kind = document.getElementById('prompt-kind');
    function refresh() {
      const terms = keyText(query.value).split(' ');
      const matches = rows.filter(row => row !== first && (!school.value || school.value === row.course.school)
        && (!kind.value || kind.value === row.kind) && terms.every(term=>row.search.includes(term)));
      content.querySelector('.prompt-count').textContent = matches.length ?
        matches.length + (matches.length === 1 ? ' passage' : ' passages') +
        ' · Selected material only. Several passages can come from one assignment.' :
        'No matching passages in this selection. Try another search or clear a filter.';
      content.querySelector('.prompt-list').innerHTML = matches.map(row =>
        card(row,link(first ? 'Compare these two' : 'Compare','prompts/'+(first ? first.id+'/' : '')+row.id,'btn smallbtn'))).join('');
    }
    query.addEventListener('input',refresh);
    school.addEventListener('change',refresh);
    kind.addEventListener('change',refresh);
    refresh();
  }

  async function show(id,other,token) {
    document.title = 'Prompts · Blackball';
    content.innerHTML = '<p class="loading">Opening prompts…</p>';
    let rows;
    try { rows = await (loading ||= load()); }
    catch (error) {
      loading = null;
      if (token === routeToken) content.innerHTML =
        '<p>Could not load the prompt tables.</p><button class="btn" data-action="retry">Try again</button>';
      console.error(error);
      return;
    }
    if (token !== routeToken) return;
    if (id === 'course') {
      const matches = rows.filter(row=>row.course.id === other);
      if (matches.length) return browse(matches,null,matches[0].course);
    }
    const first = byId(rows,id), second = byId(rows,other);
    if ((id && !first) || (other && (!second || second === first))) {
      content.innerHTML = '<p class="empty">This comparison needs two different entries. '+
        link('Browse prompts','prompts','textlink')+'</p>';
    } else if (second) content.innerHTML = compare(first,second);
    else browse(rows,first);
  }
  return {show,highlight,offer};
})();
