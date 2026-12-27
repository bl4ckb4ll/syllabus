'use strict';

const degreePathUI = (() => {
  const nationalRevision = '9db495dd4a1c1be84424f5d6ac94bbdfdcff53b9';
  const followupRevision = 'ca730aab1a2b69f45885de9cd69fae51d0b5cd99';
  const expansionRevision = '8012788da2a790609dd46984de0e55f9520cf00b';
  const nationalGuide = 'https://github.com/bl4ckb4ll/syllabus/blob/d5dcca61b7000ed20f2717aa8ffe086c362fc473/planning/2026-12-21-history/batch/README.md';
  let tables;
  let lastRoute = 'degree-path';

  async function load() {
    const names = ['degree-paths', 'degree-path-courses', 'degree-path-readings', 'degree-path-gaps', 'degree-path-copies', 'degree-path-links', 'degree-path-archive',
      'history-index', 'history-majors', 'history-matches'];
    const entries = await Promise.all(names.map(fetchTable));
    const result = Object.fromEntries(entries);
    const byUnit = key => new Map(result[key].map(r=>[r.unitid,r]));
    result.outlines = byUnit('history-majors');
    result.units = byUnit('history-index');
    const schools = new Map(result['degree-paths'].map(p=>[p.id,p.school]));
    result.bySchool = new Map(result['history-index'].filter(r=>r.path).map(r=>[schools.get(r.path),r]));
    result.placements = new Map(result['history-matches'].map(m=>[m.course,m]));
    // Index once. Avoid walking the full catalog for every path or book on a phone.
    function group(name, key) {
      const byId = new Map();
      for (const row of result[name]) {
        if (!byId.has(row[key])) byId.set(row[key],[]);
        byId.get(row[key]).push(row);
      }
      return id => byId.get(id) || [];
    }
    result.byPath = group('degree-path-readings','path');
    result.coursesFor = group('degree-path-courses','path');
    result.readingsFor = group('degree-path-readings','course');
    result.copiesFor = group('degree-path-copies','reading');
    bookAccess.register(result);
    return result;
  }

  function countLabel(count) {
    return `${count} reading ${count === 1 ? 'record' : 'records'}`;
  }


  function creditLabel(path, count) {
    const unit = path.id.startsWith('mit-') ? 'unit' : 'credit';
    return Number(count) ? ' · ' + esc(count) + ' ' + unit + (Number(count) === 1 ? '' : 's') : '';
  }

  function totals(path) {
    const readings = tables.byPath(path.id);
    const label = path.kind === 'collection' ? (+path.expected_courses === 1 ? 'section' : 'sections') : 'slots';
    const credit = path.id === 'usf-history-2026-fuse' ? ' · 30 major + 6 admission credits' :
      creditLabel(path, path.expected_credits);
    return `${esc(path.expected_courses)} ${label}${credit} · ${esc(countLabel(readings.length))}`;
  }

  function renderChooser(paths, introduction) {
    const schools = [...new Set(paths.map(path => path.school))].sort();
    const programs = new Set(paths.filter(p => p.kind !== 'collection').map(p => p.school));
    const examples = schools.filter(s => programs.has(s));
    const other = schools.filter(s => !programs.has(s));
    const cards = group => `<div class="panel-group degree-schools">${group.map(school => `<section class="compare-card">
      <h2>${esc(school)}</h2><ul>${paths.filter(path => path.school === school).map(path => `<li>
        ${link(path.title, routeFor('degree-path', path.id), 'textlink')}
        <p class="small">${totals(path)}</p>
      </li>`).join('')}</ul>
    </section>`).join('')}</div>`;
    const count = tables['degree-path-readings'].length;
    const heading = introduction || `<div class="pagehead"><div><h1>History majors</h1>
      <p class="sub">What would you read at ${schools.length} different colleges? Explore a sample major or compare individual sections. The ${count.toLocaleString('en-US')} records include repeat assignments, optional works and bookstore listings.</p></div>
      ${link('School coverage','degree-path/coverage','aside-link')}</div>
    <div class="history-pairs">
      ${link('Compare two courses','degree-path/compare','textlink')}
      ${link('Arkansas · all 11 course lists','degree-path/uam-history-2023','textlink')}
      ${link('Chattanooga · 10 of 13','degree-path/utc-history-2016','textlink')}
    </div>`;
    return heading + `<div class="history-search">
      <label for="find-reading">Find a book, author, course or school</label>
      <input id="find-reading" type="search" placeholder="Try Douglass or HIST 355">
      <label><input id="phone-only" type="checkbox"> Available in the dumbphone catalog</label>
      <p class="small" id="result-count" role="status"></p>
      <div id="all-departments"></div>
    </div>
    <div id="found-readings"></div>
    <div id="history-schools">
      <h2>Example degree paths · ${examples.length} schools</h2>
      ${cards(examples)}
      <h2>Individual courses · ${other.length} schools</h2>
      <p class="sub">These syllabi show what a section listed. The course may be an elective or an option outside the major.</p>
      ${cards(other)}
    </div>`;
  }

  function searchAcrossSchools(paths, pageSize = Infinity) {
    const field = content.querySelector('#find-reading');
    const phoneOnly = content.querySelector('#phone-only');
    const results = content.querySelector('#found-readings');
    const schools = content.querySelector('#history-schools');
    const count = content.querySelector('#result-count');
    const groups = paths.map(path => {
      const courses = tables.coursesFor(path.id);
      const byCourse = new Map(courses.map(c => [c.course, c]));
      const index = tables.byPath(path.id).map(r => {
        const c = byCourse.get(r.course);
        const words = keyText([path.school, r.author, r.title, r.isbn, c.code, c.title, c.instructor].join(' '));
        return {r, words};
      });
      return {path, byCourse, index};
    });
    let limit = pageSize;
    function search() {
      const query = keyText(field.value);
      const terms = query.split(' ');
      const active = !!query || phoneOnly.checked;
      schools.hidden = active;
      count.textContent = '';
      results.innerHTML = '';
      if (typeof classroom !== 'undefined') {
        content.querySelector('#all-departments').innerHTML = query && !phoneOnly.checked ?
          link('Search all courses and assignments for “'+field.value.trim()+'”', 'browse/'+encodeURIComponent(field.value.trim()), 'textlink') : '';
      }
      if (!active) return;
      let total = 0;
      results.innerHTML = groups.map(({path, byCourse, index}) => {
        const hits = index.filter(({r, words}) => (!phoneOnly.checked || bookAccess.edition(r)) &&
          terms.every(word => words.includes(word)));
        if (!hits.length) return '';
        const visible = hits.slice(0, Math.max(0, limit - total));
        total += hits.length;
        if (!visible.length) return '';
        return `<section class="history-results"><h2>${esc(path.school)}</h2>
          ${link(path.title, routeFor('degree-path', path.id), 'textlink')}
          ${visible.map(({r}) => renderReading([r], byCourse, true)).join('')}</section>`;
      }).join('');
      count.textContent = countLabel(total) + (total > limit ? ' · Showing the first ' + limit : '');
      if (total > limit) {
        const more = document.createElement('button');
        more.className = 'btn';
        more.textContent = 'Show more readings';
        more.addEventListener('click', () => { limit += pageSize; search(); });
        results.append(more);
      }
    }
    function reset() { limit = pageSize; search(); }
    field.addEventListener('input', reset);
    phoneOnly.addEventListener('change', reset);
  }

  function renderGaps(gaps) {
    if (!gaps.length) return '';
    return `<details class="fold degree-gaps"><summary>Open reading questions</summary>
      <ul>${gaps.map(gap => `<li>${esc(gap.description)}</li>`).join('')}</ul>
    </details>`;
  }

  function renderEvent(reading, course, showCourse, heading) {
    const book = reading.work_id && getBook(reading.work_id);
    const copies = tables.copiesFor(reading.id);
    const revision = reading.provenance.startsWith('planning/2026-12-21-history/batch/') ? 'd5dcca61b7000ed20f2717aa8ffe086c362fc473' :
      reading.provenance.startsWith('planning/2026-12-21-history/') ? expansionRevision :
      reading.provenance.startsWith('planning/2026-12-18-history/followup/') ? followupRevision :
      reading.provenance.startsWith('planning/2026-12-18-history/') ? nationalRevision :
      reading.provenance.startsWith('planning/') ?
      '9c4ad1b2286b85902dbb13842b54ed9512465e68' : '9060375a8b8219665ce91856332a24bfe1d32ac5';
    const evidence = 'https://github.com/bl4ckb4ll/syllabus/blob/' + revision + '/' + reading.provenance;
    const fields = [
      ['Title as listed', reading.title === heading.title ? '' : reading.title],
      ['Author as listed', reading.author === heading.author ? '' : reading.author],
      ['Reading status', reading.status],
      ['Portion', reading.portion],
      ['Edition', reading.edition],
      ['ISBN', reading.isbn],
      ['Source location', reading.locator]
    ].filter(([, value]) => value);
    return `<div class="degree-event" data-assignment-id="${esc(reading.id)}">${showCourse ? `<p class="overline">${esc(course.code)} · ${esc(course.term)}</p><h3>${esc(course.title)}</h3>` : ''}
      ${fields.length ? `<dl>${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>` : ''}
      <div class="sourceLine">${reading.source ? external('Source', reading.source, 'textlink') : ''}
        ${external('Evidence row', evidence, 'textlink')}
        ${book && !showCourse ? link('Existing Reading Room entry', routeFor('book', book.id), 'textlink') : ''}
      </div>
      ${bookAccess.render(reading)}
      ${copies.map(copy => `<div class="degree-copy"><p class="sourceLine">${external(copy.label, copy.url)}</p><p class="small">${esc(copy.detail)}</p></div>`).join('')}
    </div>`;
  }

  function renderReading(readings, courseById, showCourse = false) {
    const first = readings[0];
    const book = first.work_id && getBook(first.work_id);
    return `<details class="fold degree-reading" data-reading-id="${esc(first.id)}"><summary><span>${esc(first.title)}${first.author ? `<span class="small degree-meta">${esc(first.author)}</span>` : ''}${readings.length > 1 ? `<span class="small degree-meta">${readings.length} assignments</span>` : ''}</span></summary>
      ${book && showCourse ? `<div class="sourceLine degree-repeat-link">${link('Existing Reading Room entry', routeFor('book', book.id), 'textlink')}</div>` : ''}
      ${readings.map(reading => renderEvent(reading, courseById.get(reading.course), showCourse, first)).join('')}
    </details>`;
  }

  function renderCourse(path, course, readings, gaps, courseById) {
    return `<li><details class="fold degree-course" data-degree-course="${esc(course.course)}">
      <summary><span><span class="small degree-meta">${esc(course.code)} · ${esc(course.term)}</span>${esc(course.title)}<span class="small degree-meta">${esc(course.requirement_slot)} · ${esc(countLabel(readings.length))}</span></span></summary>
      <div class="degree-course-body">${placement(course)}<p class="small">${[course.instructor, course.placement].filter(Boolean).map(esc).join(' · ')}${creditLabel(path, course.credits)}</p>
        ${course.source ? `<p class="sourceLine">${external('Course source', course.source)}</p>` : ''}
        ${readings.length ? readings.map(reading => renderReading([reading], courseById)).join('') : '<p class="empty">Reading list unavailable.</p>'}
        ${renderGaps(gaps)}
      </div>
    </details></li>`;
  }

  function renderIndex(readings, courseById) {
    const grouped = new Map();
    for (const reading of readings) {
      const key = reading.work_id ? `work:${reading.work_id}` : reading.id;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(reading);
    }
    return [...grouped.values()].sort(([a], [b]) => a.title.localeCompare(b.title))
      .map(group => renderReading(group, courseById, true)).join('');
  }

  function renderPath(path, view) {
    const courses = tables.coursesFor(path.id).slice()
      .sort((a, b) => Number(a.order) - Number(b.order));
    const courseById = new Map(courses.map(course => [course.course, course]));
    const readings = tables.byPath(path.id);
    const gaps = tables['degree-path-gaps'].filter(row => row.path === path.id);
    const base = routeFor('degree-path', path.id);
    const index = view === 'readings';
    const current = (href, label, active) => `<a href="#${esc(href)}" class="textlink"${active ? ' aria-current="page"' : ''}>${label}</a>`;
    return `<div class="pagehead"><div><p class="kicker">${esc(path.school)} · ${esc(path.cohort)}</p><h1>${esc(path.title)}</h1>
      <p class="sub">${esc(path.scope)}</p></div>${link('All colleges','degree-path','aside-link')}</div>
    <p class="degree-totals">${totals(path)}</p>
    <p class="sourceLine">${external('Program or collection source', path.catalog, 'textlink')}</p>
    ${outline(tables.bySchool.get(path.school), true)}
    <p class="small">Course matches identify a number or an option in the cited rules. Check the term and route. Books belong to the particular section.</p>
    ${renderGaps(gaps.filter(gap => !gap.course))}
    <nav class="degree-views" aria-label="View this History major">${current(base, 'Courses', !index)}${current(base+'/readings', 'Reading index', index)}</nav>
    ${index ? `<section aria-label="Reading index">${renderIndex(readings, courseById)}</section>` : `<ol class="degree-courses">${courses.map(course => renderCourse(path, course,
    tables.readingsFor(course.course), gaps.filter(gap => gap.course === course.course), courseById)).join('')}</ol>`}`;
  }

  function compareSections(pair) {
    const bySchool = new Map();
    const paths = new Map(tables['degree-paths'].map(p=>[p.id,p]));
    const assigned = new Set(tables['degree-path-readings'].map(r=>r.course));
    const courses = tables['degree-path-courses'].filter(c=>assigned.has(c.course));
    const byId = new Map(courses.map(c=>[c.course,c]));
    const schoolOf = c => paths.get(c.path).school;
    for (const course of courses) {
      const school = schoolOf(course);
      if (!bySchool.has(school)) bySchool.set(school,[]);
      bySchool.get(school).push(course);
    }
    const schools = [...bySchool.keys()].sort((a,b)=>a.localeCompare(b,'en'));
    const sides = ['left','right'];
    const parts = (pair || '').split('~');
    const picked = ['utc-2100','utc-4020'].map((id,i)=>byId.get(parts[i]) || byId.get(id));
    const options = (rows,selected) => rows.map(([value,label]) =>
      `<option value="${esc(value)}"${value===selected?' selected':''}>${esc(label)}</option>`).join('');
    const button = (a,b,label) => link(label,'degree-path/compare/'+a+'~'+b,'textlink');
    content.innerHTML = `<div class="pagehead"><div><h1>Compare History courses</h1>
      <p class="sub">Select two sections. Open a title for its assigned pages, edition and source.</p></div>
      ${link('All colleges','degree-path','aside-link')}</div>
      <div class="history-pairs">
        ${button('utc-2100','utc-4020','Methods and capstone')}
        ${button('bu-200-s19','bu-200-f19','Two instructors at Boston University')}
        ${button('tamucc-mbgnd2oro','tamucc-wiqg74cn2','Corpus Christi · Same essay, different pages')}
        ${button('uprm-3241-d-2017','uprm-3242-d-2017','Puerto Rico I and II')}
        ${button('uam-3513','unm-491-fa16','Historiography at two schools')}
      </div>
      <div class="history-pair">${sides.map((side,i)=>`<section>
        <label class="study-field">School ${i+1}<select id="school-${side}">${options(schools.map(s=>[s,s]),schoolOf(picked[i]))}</select></label>
        <label class="study-field">Section ${i+1}<select id="section-${side}"></select></label>
        <div id="books-${side}"></div></section>`).join('')}</div>
      <p>${link('All colleges','degree-path','textlink')}</p>`;
    document.title='Compare History courses · Blackball';
    function draw(i) {
      const c=picked[i], path=paths.get(c.path);
      const list=tables.readingsFor(c.course);
      const status=new Map();
      for(const r of list)status.set(r.status,(status.get(r.status)||0)+1);
      const other = tables.readingsFor(picked[1-i].course);
      const shared = new Set(other.map(r=>keyText(r.title)));
      // The two HI 200 lists give Browning's book with and without its subtitle.
      const ordinaryMen = new Set(['bu-200-s19-r56', 'bu-200-f19-r65']);
      function matchLabel(r) {
        if (shared.has(keyText(r.title))) return ' · Same title in both';
        if (ordinaryMen.has(r.id) && other.some(b=>ordinaryMen.has(b.id))) return ' · Same work in both';
        return '';
      }
      content.querySelector('#books-'+sides[i]).innerHTML=`
        <h2>${esc(c.title)}</h2>
        <p class="small">${[c.code,c.term,c.instructor].filter(Boolean).map(esc).join(' · ')}</p>
        <p>${esc(c.placement)}</p>
        <p class="sourceLine">${external('Course source',c.source,'textlink')} ${link('Program context',routeFor('degree-path',path.id),'textlink')}</p>
        <p class="small">${[...status].map(([s,n])=>n+' × '+esc(s)).join(' · ')}</p>
        ${list.map(r=>`<div class="compare-reading">
          <span class="small">${esc(r.status)}<span class="match">${matchLabel(r)}</span></span>
          ${renderReading([r],byId)}
          ${r.portion?'<p class="small">'+esc(r.portion)+'</p>':''}
        </div>`).join('')}`;
    }
    function refresh() {
      picked.forEach((_,i)=>draw(i));
      lastRoute = 'degree-path/compare/'+picked.map(c=>c.course).join('~');
      if (typeof history!=='undefined' && typeof location!=='undefined' && location.hash!=='#'+lastRoute) {
        try { history.replaceState(null,'','#'+lastRoute); } catch { /* File viewers may disallow URL changes. */ }
      }
    }
    sides.forEach((side,i)=>{
      const school=content.querySelector('#school-'+side);
      const section=content.querySelector('#section-'+side);
      function populate() {
        const choices=bySchool.get(schoolOf(picked[i]));
        section.innerHTML=options(choices.map(c=>[c.course,[c.code,c.term,c.instructor,c.title].filter(Boolean).join(' · ')]),picked[i].course);
      }
      populate();
      school.addEventListener('change',()=>{picked[i]=bySchool.get(school.value)[0];populate();refresh();});
      section.addEventListener('change',()=>{picked[i]=byId.get(section.value);refresh();});
    });
    refresh();
  }


  const hasLead = row => Number(row.web) + Number(row.cc_urls) + Number(row.portal) > 0;
  const category = row => row.path ? 'books' : hasLead(row) ? 'leads' : 'open';
  const statusLabels = {
    first:'First-major graduate', second_only:'Second major only',
    zero:'Zero awards reported', no_row:'No History row'
  };
  const crawlLabels = {
    no_domain_rows:'No captures found', outside_edu:'Outside .edu search',
    no_url_candidate:'No matching URL', url_candidates:'Possible URLs'
  };

  const hasRule = r => ['direct','indexed','retained'].includes(r.major);
  const sourceKind = {direct:'Reviewed source',indexed:'Indexed excerpt',retained:'Earlier review'};
  function outline(unit, open=false) {
    const rule = tables.outlines.get(unit?.unitid);
    if (!rule) return '<p class="small">Major requirements unverified</p>';
    const plan = rule.scope==='plan';
    const title = [plan?'Illustrative plan only':rule.program,rule.catalog_year || 'Year unknown',rule.total].filter(Boolean);
    return `<details class="history-rule"${open?' open':''}>
      <summary>${title.map(esc).join(' · ')}</summary>
      <p>${plan?'Suggested sequence only. ':''}${esc(rule.required)}</p>
      ${rule.choices?'<p>'+esc(rule.choices)+'</p>':''}
      ${rule.notes?'<p class="small">'+esc(rule.notes)+'</p>':''}
      <p class="small">${external(sourceKind[rule.evidence],rule.url,'textlink')} · ${esc(rule.locator)}</p>
    </details>`;
  }

  function placement(course) {
    const m=tables.placements.get(course.course);
    if (!m) return '';
    const labels={required:'Required course number',choice:'One eligible choice',other_track:'Track-specific requirement',
      dual:'Major and general education',general:'General education evidence'};
    return `<p class="small">${external(labels[m.role],m.url,'textlink')} · ${esc(m.basis)}</p>`;
  }

  function renderCampus(row) {
    const paths = tables['degree-paths'];
    const school = paths.find(p=>p.id===row.path)?.school;
    const choices = school ? paths.filter(p=>p.school===school) : [];
    const evidence = choices.length > 1 ? choices.map(p=>{
      const count = tables['degree-path-readings'].filter(r=>r.path===p.id).length;
      return link(p.title + ' · ' + countLabel(count), routeFor('degree-path',p.id),'textlink');
    }).join('<br>') : row.path ? link(countLabel(+row.readings),routeFor('degree-path',row.path),'textlink') :
      hasLead(row) ? 'Possible source · needs review' : 'Reading list unknown';
    const web = row.batches ? row.web + ' candidate URLs' : 'Outside grouped search';
    return `<li class="campus">
      <p class="overline">${esc(row.state)} · ${esc(row.city)} · IPEDS ${esc(row.unitid)}</p>
      <h2>${esc(row.institution)}</h2>
      ${outline(row)}
      <p>${evidence}</p>
      ${row.path?`<p class="small">${esc(row.assigned)} explicitly assigned, required or scheduled · ${esc(row.assigned_in_matched_courses)} in courses linked to a major rule</p>`:''}
      <details><summary class="small">Search details</summary>
        <p>${esc(statusLabels[row.report])} · ${esc(row.domains.split('|').join(', ') || 'Domain unknown')}</p>
        <p>Web · ${esc(web)} · ${esc(row.extracted)} of ${esc(row.pdf_attempts)} PDFs yielded text</p>
        ${+row.checked ? '<p>Follow-up · ' + esc(row.readable) + ' of ' + esc(row.checked) + ' URLs yielded text. Contents may be unrelated.</p>' : ''}
        <p>Common Crawl · ${esc(+row.cc_urls ? row.cc_urls + ' candidate URLs' : crawlLabels[row.cc_status])}</p>
        ${+row.portal ? '<p>Public portal · ' + esc(row.portal) + ' section candidates</p>' : ''}
        ${row.lead ? external('Inspect a candidate source',row.lead,'textlink') : ''}
      </details>
    </li>`;
  }

  function displayCoverage(directory) {
    const reported = directory.filter(r => r.report !== 'no_row');
    const count = kind => reported.filter(r => category(r) === kind).length;
    const states = [...new Set(directory.map(r => r.state))].sort();
    const records = directory.map(r => {
      const rule = tables.outlines.get(r.unitid);
      const words = keyText([r.institution,r.city,r.unitid,r.domains,rule?.program,rule?.catalog_year,
        rule?.required,rule?.choices,rule?.notes].join(' '));
      return {...r,...tables.units.get(r.unitid),words};
    })
      .sort((a,b) => a.institution.localeCompare(b.institution,'en'));
    const frameRows = records.filter(r=>r.frame==='positive_us');
    const programs = reported.length.toLocaleString('en-US');
    const extra = directory.filter(r => r.path && r.report === 'no_row');
    const extraLinks = extra.map(r => link(r.institution,routeFor('degree-path',r.path),'textlink'));
    content.innerHTML = `<div class="pagehead"><div>
      <p class="kicker">History majors · December 2026</p>
      <h1>School coverage</h1>
      <p class="sub">Among ${frameRows.length.toLocaleString('en-US')} reporting units in the 50 states and DC with History bachelor’s completions, ${frameRows.filter(hasRule).length} have a documented major rule and ${frameRows.filter(r=>+r.assigned).length} have explicit reading assignments or schedules. ${frameRows.filter(r=>hasRule(r) && +r.assigned).length} have both.</p>
      <p class="small">Of ${programs} schools with a History bachelor’s record in 2024 or 2025, ${count('books')} have readings here. Another ${count('leads')} have earlier reading leads to check. For ${count('open')}, those searches found no reading lead.</p></div>
      ${link('Browse readings','degree-path','aside-link')}</div>
      <p class="coverage-note">The wider list includes zero awards and territories. Both lists include second majors. A rule can be partial or historical. Reading totals also include optional works and listings. Schools with reading evidence outside that list include ${extraLinks.join(', ')}. Choose the full directory to look for other schools.</p>
      <div class="coverage-controls">
        <label class="study-field">School, course or rule<input id="coverage-name" type="search" placeholder="Try HI 200 or capstone"></label>
        <label class="study-field">State or territory<select id="coverage-state"><option value="">All</option>${states.map(s => '<option>' + esc(s) + '</option>').join('')}</select></label>
        <label class="study-field">Directory<select id="coverage-frame">
          <option value="reported">All History records</option><option value="positive_us">Positive · states + DC</option><option value="all">Full IPEDS directory</option>
          <option value="first">First-major graduate</option><option value="second_only">Second major only</option>
          <option value="zero">Zero awards</option><option value="no_row">No History row</option>
        </select></label>
        <label class="study-field">Evidence<select id="coverage-filter">
          <option value="">All results</option><option value="books">Any reading record</option>
          <option value="assigned">Assigned or scheduled</option><option value="both">Rule and assignments</option>
          <option value="matched">Major-linked assignments</option><option value="listing">Only other listings</option>
          <option value="leads">Leads to review</option><option value="open">No lead found</option>
        </select></label>
        <label class="study-field">Major requirements<select id="coverage-rule">
          <option value="">Any status</option><option value="known">Rule found</option>
          <option value="gap">Rule missing</option><option value="plan">Plan only</option>
          <option value="direct">Reviewed source</option><option value="indexed">Indexed excerpt</option>
          <option value="retained">Earlier review</option><option value="dated">Dated rule</option>
        </select></label>
      </div>
      <p class="small coverage-note">A campus can have both kinds of evidence in different years. Major-linked counts require a separate course match. General education alone never qualifies. Schools can share a domain. Grouped searches can miss a site entirely. A lead can be a catalog, proposal or unrelated course. Only reviewed readings appear in the collection. ${external('Sources and search methods',nationalGuide,'textlink')}</p>
      <p id="coverage-count" role="status"></p>
      <ul class="campus-list" id="coverage-rows"></ul>
      <button class="btn" id="coverage-more" type="button">Show more schools</button>`;
    const field = name => content.querySelector('#coverage-' + name);
    let limit = 30;
    function refresh() {
      const terms = keyText(field('name').value).split(' ');
      const state = field('state').value, filter = field('filter').value, frame = field('frame').value || 'reported';
      const rule = field('rule').value;
      const results = records.filter(r => {
        if (frame==='reported' ? r.report==='no_row' : !['all',r.frame,r.report].includes(frame)) return false;
        if (state && r.state!==state) return false;
        if (rule && ![r.major,hasRule(r)?'known':'gap',hasRule(r)&&r.catalog_year?'dated':''].includes(rule)) return false;
        if (filter && ![category(r),+r.assigned?'assigned':r.path?'listing':'',
            +r.assigned && hasRule(r)?'both':'',+r.assigned_in_matched_courses?'matched':''].includes(filter)) return false;
        return terms.every(t=>r.words.includes(t));
      });
      field('rows').innerHTML = results.slice(0,limit).map(renderCampus).join('');
      field('count').textContent = results.length ? 'Showing ' + Math.min(limit, results.length) + ' of ' +
        results.length + (results.length === 1 ? ' school' : ' schools') : 'No schools match. Try the full directory or clear a filter.';
      field('more').hidden = results.length <= limit;
    }
    for (const key of ['name','state','filter','frame','rule']) {
      field(key).addEventListener(key === 'name' ? 'input' : 'change', () => { limit = 30; refresh(); });
    }
    field('more').addEventListener('click', () => { limit += 30; refresh(); });
    refresh();
  }

  async function showCoverage(token) {
    lastRoute = 'degree-path/coverage';
    document.title = 'History school coverage · Blackball';
    if (!tables.coverage) {
      content.innerHTML = '<p>Opening the school directory…</p>';
      try {
        const [,rows] = await fetchTable('history-coverage');
        tables.coverage = rows;
      } catch {
        if (token === routeToken) content.innerHTML = '<p>Could not open the directory.</p><button class="btn" data-action="retry">Retry</button>';
        return;
      }
    }
    if (token === routeToken) displayCoverage(tables.coverage);
  }

  async function show(id, view, token, options = {}) {
    if (!tables) {
      content.innerHTML = '<section class="loading"><h1>History majors</h1><p>Opening the degree paths…</p></section>';
      try {
        tables = await load();
      } catch {
        if (token === routeToken) content.innerHTML = '<section class="loading"><h1>History majors could not load</h1><button class="btn" data-action="retry">Retry</button></section>';
        return;
      }
    }
    if (token !== routeToken) return;
    if (id === 'compare') return compareSections(view);
    if (id === 'coverage') return showCoverage(token);
    const paths = tables['degree-paths'];
    const path = paths.find(row => row.id === id);
    document.title = (path ? path.school + ' History major' : 'History majors') + ' · Blackball';
    lastRoute = path ? routeFor('degree-path', id, view === 'readings' ? view : '') : 'degree-path';
    if (!path && id) {
      content.innerHTML = `<section class="loading"><h1>History major unavailable</h1>${link('Browse History majors', 'degree-path', 'textlink')}</section>`;
      return;
    }
    content.innerHTML = path ? renderPath(path, view) : renderChooser(paths, options.introduction);
    if (!path) searchAcrossSchools(paths, options.pageSize);
  }

  return {show, backRoute: () => lastRoute};
})();
