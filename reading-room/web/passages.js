'use strict';

// The section in a saved link selects both texts. Only the two text columns
// enter an extract, never the question, note, source metadata or other sections.
const passageUI = (() => {
  const dossier = 'https://github.com/bl4ckb4ll/blackball/blob/7d437e08ee0f311f60c7b38b7f1c100c9c957074/sources/g-w-f-hegel/philosophy-of-right/README.md';
  const reading = 'ph-9aad9af2ce7f8b950811';
  const path = (section,mode) => 'philosophy/hegel-right/'+section+'/'+mode;
  const label = section => section==='253r' ? '§253 remark' : '§'+section;
  const prefixOf = mode => mode.startsWith('words-') ? mode.slice(6) : '';
  const validPrefix = value => /^\p{L}[\p{L}\p{M}]{0,31}$/u.test(value);

  function extract(text,mode) {
    if (mode==='read') return text;
    if (mode==='first') return text.split(/(?<=\.)\s+/,1)[0];
    if (mode==='last') return text.split(/(?<=\.)\s+/).at(-1);
    const prefix = prefixOf(mode).normalize('NFC').toLowerCase();
    const words = text.match(/\p{L}[\p{L}\p{M}]*/gu) || [];
    return words.filter(word=>word.normalize('NFC').toLowerCase().startsWith(prefix)).join(' ');
  }

  function show(data,section,rawMode) {
    const parts = data.passages.filter(row=>row.reading===reading);
    const part = parts.find(row=>row.section===section);
    const work = data.readings.find(row=>row.id===reading);
    const course = data.course.get(work?.course);
    let mode;
    try { mode = decodeURIComponent(rawMode); } catch { return notFound(); }
    const prefix = prefixOf(mode);
    if (!part || !course || (!['read','first','last'].includes(mode) && !validPrefix(prefix))) return notFound();

    const choice = (name,url,active) => '<a class="btn smallbtn" href="#'+esc(url)+'"'+
      (active?' aria-current="page"':'')+'>'+esc(name)+'</a>';
    const tabs = parts.map(row=>choice(label(row.section),path(row.section,mode),row===part));
    const views = [['read','Full text'],['first','First sentence'],['last','Last sentence'],
      [prefix ? mode : 'words-g','Words by prefix']];
    const modes = views.map(([value,title])=>choice(title,path(section,value),mode===value));
    const rule = prefix ?
      'Keep words beginning with these letters. Ignore case. Preserve order, spelling and repeats. Punctuation breaks words.' :
      'Take the '+mode+' sentence in each version. A full stop followed by whitespace ends a sentence here.';
    function column(language,title) {
      const full = part[language], result = extract(full,mode);
      const comparison = mode==='read' ? '' : result===full ?
        '<p class="small">This kept the whole passage.</p>' :
        '<details class="fold"><summary>Compare with full text</summary><p lang="'+language+'">'+esc(full)+'</p></details>';
      return '<section><h2>'+title+'</h2>'+(result ?
        '<p class="passage-text" lang="'+language+'">'+esc(result)+'</p>' :
        '<p class="small">No matching words.</p>')+comparison+'</section>';
    }
    const scope = section==='253r' ? 'Excerpt from the end of the remark' : 'Main paragraph';
    document.title = 'Hegel · '+label(section)+' · '+views.find(([value])=>value===mode)[1]+' · Blackball';
    content.innerHTML = `<article class="ph-view passage">
      <div class="sourceLine">${link('‹ Philosophy','philosophy','textlink')}
        ${link('Course reading list','philosophy/'+course.id,'textlink')}</div>
      <p class="kicker">${esc(work.author)} · ${esc(work.title)} · ${label(section)}</p>
      <h1>${esc(part.question)}</h1>
      <p class="passage-note">${esc(part.note)}</p>
      <p class="small">Blackball interpretation · Here the corporation is an authorized trade association.</p>
      <div class="actions" role="group" aria-label="Passage">${tabs.join('')}</div>
      <div class="actions" role="group" aria-label="View">${modes.join('')}</div>
      ${prefix ? `<form id="passage-prefix" class="actions">
        <label>Starts with <input value="${esc(prefix)}" required maxlength="32" size="8" spellcheck="false"></label>
        <button class="btn smallbtn">Show words</button></form>` : ''}
      <p class="small">${scope}${mode==='read'?'':' · '+rule}</p>
      <div class="passage-pair">${column('en','Working English')}${column('de','German')}</div>
      <footer>
        <p>${esc(course.school)} · ${esc(course.code)} · ${esc(course.term)} · ${esc(work.date)}</p>
        <p class="small">The schedule lists ${esc(work.portion)}. The selection, AI-assisted translation and notes are Blackball’s.
        The syllabus allows different editions.</p>
        <p class="sourceLine">${external('Syllabus · p. 5',course.url+'#page=5','textlink')}
        ${external('German source',part.source,'textlink')}
        ${external('Translation notes and instructions',dossier+'#sources','textlink')}</p>
      </footer></article>`;
    if (prefix) {
      const form = document.querySelector('#passage-prefix');
      const input = form.querySelector('input');
      input.oninput = () => input.setCustomValidity('');
      form.onsubmit = event => {
        event.preventDefault();
        const value = input.value.trim().normalize('NFC');
        if (!validPrefix(value)) {
          input.setCustomValidity('Enter a word or its first letters.');
          return input.reportValidity();
        }
        location.hash = path(section,'words-'+encodeURIComponent(value));
      };
    }
  }
  return {show,reading,path};
})();
