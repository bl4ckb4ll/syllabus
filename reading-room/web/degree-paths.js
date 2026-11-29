'use strict';

const degreePathUI = (() => {
  let tables;
  let lastRoute = 'degree-path';

  async function load() {
    const names = ['degree-paths', 'degree-path-courses', 'degree-path-readings', 'degree-path-gaps', 'degree-path-copies'];
    const entries = await Promise.all(names.map(fetchTable));
    return Object.fromEntries(entries);
  }

  function countLabel(count) {
    return `${count} reading ${count === 1 ? 'record' : 'records'}`;
  }

  function renderChooser(paths) {
    const schools = [...new Set(paths.map(path => path.school))];
    return `<div class="pagehead"><div><h1>History majors</h1><p class="sub">Choose a college to see one way through its History major and the readings documented for those courses.</p></div></div>
    <div class="panel-group degree-schools">${schools.map(school => `<section class="compare-card">
      <h2>${esc(school)}</h2><ul>${paths.filter(path => path.school === school).map(path => `<li>
        ${link(path.title, routeFor('degree-path', path.id), 'textlink')}
        <p class="small">${esc(path.expected_courses)} courses · ${esc(path.expected_credits)} credits</p>
      </li>`).join('')}</ul>
    </section>`).join('')}</div>`;
  }

  function renderGaps(gaps) {
    if (!gaps.length) return '';
    return `<details class="fold degree-gaps"><summary>Open reading questions</summary>
      <ul>${gaps.map(gap => `<li>${esc(gap.description)}</li>`).join('')}</ul>
    </details>`;
  }

  function renderEvent(reading, course, showCourse, heading) {
    const book = reading.work_id && getBook(reading.work_id);
    const copies = tables['degree-path-copies'].filter(row => row.reading === reading.id);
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
      <div class="sourceLine">${reading.source ? external('Assignment source', reading.source) : ''}
        ${book && !showCourse ? link('Existing Reading Room entry', routeFor('book', book.id), 'textlink') : ''}
      </div>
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

  function renderCourse(course, readings, gaps, courseById) {
    return `<li><details class="fold degree-course" data-degree-course="${esc(course.course)}">
      <summary><span><span class="small degree-meta">${esc(course.code)} · ${esc(course.term)}</span>${esc(course.title)}<span class="small degree-meta">${esc(course.requirement_slot)} · ${esc(countLabel(readings.length))}</span></span></summary>
      <div class="degree-course-body"><p class="small">${[course.instructor, course.credits ? `${course.credits} credits` : '', course.placement].filter(Boolean).map(esc).join(' · ')}</p>
        ${course.source ? `<p class="sourceLine">${external('Course source', course.source)}</p>` : ''}
        ${readings.length ? readings.map(reading => renderReading([reading], courseById)).join('') : '<p class="empty">Reading list unavailable.</p>'}
        ${renderGaps(gaps)}
      </div>
    </details></li>`;
  }

  function renderIndex(readings, courseById) {
    const grouped = new Map();
    for (const reading of readings) {
      const key = reading.work_id && getBook(reading.work_id) ? `work:${reading.work_id}` : reading.id;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(reading);
    }
    return [...grouped.values()].sort(([a], [b]) => a.title.localeCompare(b.title))
      .map(group => renderReading(group, courseById, true)).join('');
  }

  function renderPath(path, view) {
    const courses = tables['degree-path-courses'].filter(row => row.path === path.id)
      .sort((a, b) => Number(a.order) - Number(b.order));
    const courseById = new Map(courses.map(course => [course.course, course]));
    const readings = tables['degree-path-readings'].filter(row => row.path === path.id);
    const gaps = tables['degree-path-gaps'].filter(row => row.path === path.id);
    const base = routeFor('degree-path', path.id);
    const index = view === 'readings';
    const current = (href, label, active) => `<a href="#${esc(href)}" class="textlink"${active ? ' aria-current="page"' : ''}>${label}</a>`;
    return `<div class="pagehead"><div><p class="kicker">${esc(path.school)} · ${esc(path.cohort)}</p><h1>${esc(path.title)}</h1>
      <p class="sub">${esc(path.scope)}</p></div>${link('All colleges','degree-path','aside-link')}</div>
    <p class="degree-totals">${courses.length} courses · ${esc(path.expected_credits)} credits · ${esc(countLabel(readings.length))}</p>
    <p class="sourceLine">${external('Degree catalog', path.catalog)}</p>
    ${renderGaps(gaps.filter(gap => !gap.course))}
    <nav class="degree-views" aria-label="View this History major">${current(base, 'Courses', !index)}${current(base+'/readings', 'Reading index', index)}</nav>
    ${index ? `<section aria-label="Reading index">${renderIndex(readings, courseById)}</section>` : `<ol class="degree-courses">${courses.map(course => renderCourse(course,
    readings.filter(reading => reading.course === course.course), gaps.filter(gap => gap.course === course.course), courseById)).join('')}</ol>`}`;
  }

  async function show(id, view, token) {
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
    const paths = tables['degree-paths'];
    const path = paths.find(row => row.id === id);
    document.title = (path ? path.school + ' History major' : 'History majors') + ' · Blackball';
    lastRoute = path ? routeFor('degree-path', id, view === 'readings' ? view : '') : 'degree-path';
    if (!path && id) {
      content.innerHTML = `<section class="loading"><h1>History major unavailable</h1>${link('Browse History majors', 'degree-path', 'textlink')}</section>`;
      return;
    }
    content.innerHTML = path ? renderPath(path, view) : renderChooser(paths);
  }

  return {show, backRoute: () => lastRoute};
})();
