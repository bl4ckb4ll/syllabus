'use strict';

const philosophyUI = (() => {
  let loading, data;
  const labels = {offering:'Dated offering', undated:'Term unresolved', master:'Master outline',
    sample:'Sample', draft:'Draft', other:'Outside scope', variant:'Alternate version',
    unresolved:'Unresolved identity', required:'Required', scheduled:'Scheduled',
    listed:'Listed only', optional:'Optional', bibliography:'Bibliography'};
  const tableNames = ['courses','readings','linked','programs','coverage','matches','archive','links','phone','majors','frame','gaps','index','sourcesCatalog'];
  const filter = {query:'', scope:'assigned', school:''};
  const includesAssignment = r => ['scheduled','required'].includes(r.status);

  const joined = fields => fields.filter(Boolean).join(' · ');
  const codeLabel = c => joined([c.code, c.title, c.term]);
  const index = rows => new Map(rows.map(r=>[r.id,r]));
  function by(rows,key) {
    const groups = new Map();
    for (const row of rows) {
      if (!groups.has(row[key])) groups.set(row[key], []);
      groups.get(row[key]).push(row);
    }
    return id => groups.get(id) || [];
  }
  async function load() {
    const tables = await Promise.all(tableNames.map(name=>fetchTable('philosophy-'+name)));
    const result = Object.fromEntries(tables.map(([k,v])=>[k.slice(11),v]));
    bookAccess.register({'degree-path-archive':result.archive, 'degree-path-links':result.links,
      'phone-links':result.phone});
    result.course = index(result.courses);
    result.work = by(result.readings,'course');
    result.rules = by(result.programs,'school');
    result.linksToRules = by(result.matches,'document');
    result.sources = index([...result.courses,...result.linked]);
    for (const r of result.readings) {
      r.lookup = keyText(joined([r.author,r.title,r.portion,r.edition,r.date,r.isbn]));
    }
    return result;
  }
  function program(rule, code='') {
    const title = joined([rule.program,rule.catalog_year,rule.rule,code]);
    return '<div class="ph-rule"><strong>'+esc(title)+'</strong><p>'+esc(rule.note)+'</p>'+
      (rule.codes ? '<p class="small">'+esc(rule.codes)+'</p>' : '')+
      external(rule.locator, rule.source_url, 'textlink')+'</div>';
  }
  function requirements(school, course) {
    const rules = data.rules(school);
    const matches = course ? data.linksToRules(course.id) : [];
    const display = course ? matches.map(m=>program(rules.find(r=>r.rule===m.rule &&
      r.source_url===m.source_url && r.codes.split(', ').includes(m.code)),m.code)) : rules.map(r=>program(r));
    return '<details class="fold"><summary>'+(course?'Catalog entries with this code':'Program and core curriculum evidence')+
      ' ('+display.length+')</summary><p class="small">Check the program, campus and year. Catalog rules can change. A course may satisfy both a major requirement and general education. A match does not establish that this reading was required of every major.</p>'+
      (display.join('') || '<p>No reviewed match.</p>')+'</details>';
  }
  function entry(r) {
    const src = data.sources.get(r.source);
    const page = /^PDF p\. (\d+)/.exec(r.locator);
    const url = page ? src.url.split('#')[0]+'#page='+page[1] : src.url;
    return '<article class="ph-work" id="'+esc(r.id)+'"><p class="overline">'+esc(joined([labels[r.status],r.date]))+'</p>'+
      '<h3>'+esc(r.title)+'</h3><p>'+esc(r.author)+'</p>'+
      (r.portion?'<p><strong>'+esc(r.portion)+'</strong></p>':'')+
      '<p class="small">'+esc(r.edition)+'</p><p class="sourceLine">'+
      external((r.course===r.source?'Syllabus':'Reading schedule')+' · '+r.locator,url)+'</p>'+
      (r.id===passageUI.reading ? link('Read §§251–254 in English and German',passageUI.path('251','read'),'btn') : '')+
      bookAccess.render(r)+'</article>';
  }
  function detail(id) {
    const c = data.course.get(id);
    if (!c) return notFound();
    const readings = data.work(c.id);
    const linked = data.linked.find(r=>r.document===id);
    const assigned = readings.filter(includesAssignment);
    const extra = readings.filter(r=>!includesAssignment(r));
    const highlight = readings.find(r=>filter.scope==='phone' ? bookAccess.edition(r) :
      filter.query && keyText(filter.query).split(/ +/).every(t=>r.lookup.includes(t)));
    content.innerHTML = '<div class="ph-view">'+link('‹ All philosophy courses','philosophy','textlink')+
      '<div class="subhead"><p class="kicker">'+esc(joined([c.school, labels[c.kind]]))+'</p><h1>'+
      esc(c.title || c.code)+'</h1><p class="author">'+esc(joined([c.code,c.term,c.instructor]))+'</p>'+
      (c.gen_ed?'<p>Curriculum designation · '+esc(c.gen_ed)+'</p>':'')+
      '<p>'+esc(c.notes)+'</p><p class="sourceLine">'+external('Syllabus · '+c.locator,c.url)+
      (linked?external('Reading schedule',linked.url):'')+'</p></div>'+
      (c.kind==='offering'?'':'<p class="ph-alert">Excluded from dated assignment totals. Roles below describe this document only.</p>')+
      (c.version==='changed'?'<p class="ph-alert">Reviewed from a new version. The December 19 file differed.</p>':'')+
      requirements(c.school,c)+(highlight?'<button class="btn soft" id="ph-jump">Jump to '+esc(highlight.title)+'</button>':'')+
      '<p class="small">Partial record. Dates and portions follow the source. Search links do not guarantee a copy. AbeBooks may pay an affiliate commission.</p>'+
      '<h2>Required and scheduled ('+assigned.length+')</h2>'+
      (assigned.map(entry).join('')||'<p>No definite reading recovered.</p>')+
      (extra.length?'<h2>Other material ('+extra.length+')</h2>'+extra.map(entry).join(''):'')+
      '<details class="fold"><summary>Source fingerprints</summary><p>Syllabus · '+esc(c.sha256)+'</p>'+
      (linked?'<p>Reading schedule · '+esc(linked.sha256)+'</p>':'')+'</details></div>';
    if (highlight) document.querySelector('#ph-jump').onclick=()=>document.getElementById(highlight.id).scrollIntoView();
  }
  function refresh() {
    const terms = keyText(filter.query).split(/ +/).filter(Boolean);
    const container = document.querySelector('#ph-results');
    const results = [];
    let works = 0;
    for (const s of data.coverage) {
      if (filter.school && filter.school!==s.domain) continue;
      if (filter.scope==='coverage') {
        if (!terms.every(t=>keyText([s.school,s.domain,...data.rules(s.school).map(r=>r.program+' '+r.codes)].join(' ')).includes(t))) continue;
        results.push('<div class="box"><h3>'+esc(s.school)+'</h3><p>'+s.assigned_documents+' of '+s.selected+
          ' documents with dated assignments · '+s.assignments+' records</p>'+requirements(s.school)+'</div>');
        continue;
      }
      for (const c of data.courses.filter(c=>c.school===s.school)) {
        const words = keyText(joined([c.school,c.instructor,codeLabel(c),c.gen_ed]));
        const rest = terms.filter(t=>!words.includes(t));
        const all = data.work(c.id);
        if (['major','core'].includes(filter.scope)) {
          const roles = filter.scope==='major' ? ['prescribed','choose-one','distribution','elective'] : ['general-education'];
          if (!data.linksToRules(c.id).some(m=>roles.includes(m.rule))) continue;
        }
        const rows = all.filter(r=>{
          if (['assigned','major','core'].includes(filter.scope) && (c.kind!=='offering'||!includesAssignment(r))) return false;
          if (filter.scope==='phone' && !bookAccess.edition(r)) return false;
          if (filter.scope==='other' && includesAssignment(r)) return false;
          return rest.every(t=>r.lookup.includes(t));
        });
        if (filter.scope==='gaps' && c.kind==='offering' && all.some(includesAssignment)) continue;
        if (!rows.length && (rest.length || !['all','gaps'].includes(filter.scope))) continue;
        works+=rows.length;
        const sample = [...new Set(rows.map(r=>joined([r.author,r.title])))].slice(0,2);
        results.push('<article class="box"><p class="overline">'+esc(joined([c.school,labels[c.kind]]))+'</p>'+
          '<h3>'+link(codeLabel(c)||'Review document','philosophy/'+c.id,'textlink')+'</h3>'+
          '<p class="small">'+esc(joined([c.instructor,rows.length+' matching records',c.version==='changed'?'New version':'']))+'</p>'+
          '<p>'+esc(sample.join(' / '))+'</p></article>');
      }
    }
    document.querySelector('#ph-count').textContent = results.length+(filter.scope==='coverage'?' schools':' documents · '+works.toLocaleString('en-US')+' matching records');
    container.innerHTML = results.join('') || '<p>No matches. Try all documents or check school coverage.</p>';
  }
  function browse() {
    const a = data.coverage.filter(r=>Number(r.assigned_documents));
    const total = field => a.reduce((sum,s)=>sum+Number(s[field]),0).toLocaleString('en-US');
    const schools = data.coverage.slice().sort((a,b)=>a.school.localeCompare(b.school));
    content.innerHTML = '<div class="ph-view"><div class="subhead"><p class="kicker">Blackball · College reading lists</p>'+
      '<h1>Philosophy</h1><p class="sub">'+total('assignments')+' required or scheduled readings in '+total('assigned_documents')+
      ' dated documents from '+a.length+' schools.</p><p>Find a book, see which portions a class read, or check the school’s major requirements.</p>'+
      '<div class="actions">'+link('Compare philosophy curricula','philosophy/curricula','btn')+
      link('Read Hegel on having to prove yourself',passageUI.path('253','read'),'btn soft')+'</div></div>'+
      '<div class="ph-controls"><label class="searchbox"><span class="sr-only">Search readings and courses</span><input id="ph-query" type="search" placeholder="Work, author, course or instructor" value="'+esc(filter.query)+'"></label>'+
      select('ph-school','School',[['','All 167 schools'],...schools.map(s=>[s.domain,s.school])],filter.school)+
      select('ph-scope','Evidence', [['assigned','Dated assignments'],['major','Major code matches'],['core','General education code matches'],['all','All documents'],['other','Optional, bibliography or listed'],['phone','Dumbphone editions'],['gaps','Outside assignment count'],['coverage','School coverage and majors']],filter.scope)+'</div>'+
      '<details class="fold"><summary>Scope and downloads</summary><p>357 selected URLs yielded 349 different files. We reviewed individual passages and some schedules remain partial. A record can describe a whole text or one session. Repeated texts count separately. Samples, drafts, master outlines, uncertain terms, variants and attribution problems are outside dated totals. No complete degree is implied.</p>'+
      '<p>School coverage and majors includes historical programs and schools without readings. The original roster came from History. '+external('Review the evidence and methods','https://github.com/bl4ckb4ll/blackball/tree/695cd515e83f237dc448da1639da0d8319a0706e/education/philosophy/readings','textlink')+'</p><div class="sourceLine">'+
      tableNames.map(n=>'<a href="data/philosophy-'+n+'.tsv" download>'+n+'.tsv</a>').join(' ')+'</div></details>'+
      '<p id="ph-count" role="status" class="small"></p><div id="ph-results"></div></div>';
    for (const field of ['query','school','scope']) {
      document.querySelector('#ph-'+field).addEventListener(field==='query'?'input':'change',e=>{
        filter[field]=e.target.value;
        if (field==='school' && !data.coverage.some(s=>s.domain===filter.school && Number(s.assigned_documents)) && filter.school && filter.scope==='assigned') {
          filter.scope='coverage'; document.querySelector('#ph-scope').value='coverage';
        }
        refresh();
      });
    }
    refresh();
  }
  async function show(id,token,left,right) {
    content.innerHTML='<p class="loading">Opening philosophy readings…</p>';
    try {
      data=await (loading ||= load());
      if (token!==routeToken) return;
      document.title='Philosophy · Blackball';
      if (id==='curricula') return curriculaUI.show(data,left,right,program);
      if (id==='hegel-right') {
        data.passages ??= (await fetchTable('philosophy-passages'))[1];
        if (token===routeToken) passageUI.show(data,left,right);
        return;
      }
      if (id==='school' && data.coverage.some(r=>r.domain===left)) {
        Object.assign(filter,{query:'',scope:'assigned',school:left});
        return browse();
      }
      if (id) detail(id); else browse();
    } catch (error) {
      loading=null;
      if (token===routeToken) content.innerHTML='<p>Could not load philosophy readings.</p>'+external('Source directory','https://github.com/bl4ckb4ll/blackball/tree/b27e249b7b9782868124fa6ede9b3d54918f36ca/education/philosophy');
      console.error(error);
    }
  }
  return {show};
})();
