'use strict';

// The 167-school reading sample and the nationwide program inventory overlap.
// Bind by the reviewed campus entry, never by a shared host or a course number alone.
const curriculaUI = (() => {
  const filters = {query:'', state:'', scope:'all', limit:30};
  const fields = [['total','Major size'], ['prescribed','Named requirements'], ['choices','Choices and electives'],
    ['upper_level','Level restrictions'], ['capstone','Capstone or final work'], ['note','Notes']];
  const majorRule = r => ['prescribed','choose-one','elective','distribution'].includes(r.rule);
  const route = (...ids) => ['philosophy','curricula',...ids.filter(Boolean)].join('/');
  const caption = r => r.origin==='outline'?'Program outline':'Selected rules';
  const tag = r => r.support==='indexed'?'Indexed excerpt only':'Direct source';
  const join = xs => xs.filter(Boolean).join(' · ');

  function show(data, left, right, renderRule) {
    document.title = 'Philosophy curricula · Blackball';
    const schools = data.index.filter(r=>r.support!=='none').sort((a,b)=>a.school.localeCompare(b.school));
    const outlines = new Map(data.majors.map(r=>[r.domain,r]));
    const unit = new Map(data.frame.map(r=>[r.unitid,r]));
    const checks = new Map(data.sourcesCatalog.map(r=>[r.url,r]));
    const byDomain = new Map(schools.map(r=>[r.domain,r]));
    const chosen = [...new Set([left,right])].map(k=>byDomain.get(k)).filter(Boolean);
    const total = data.frame.filter(r=>r.status!=='zero').length;
    const gaps = data.gaps.filter(r=>r.status!=='zero').length;
    const allGaps = [...data.gaps].sort((a,b)=>a.institution.localeCompare(b.institution));
    const indexed = schools.filter(r=>r.support==='indexed').length;
    const rules = row => data.rules(row.school).filter(majorRule);
    const labels = row => {
      const m = outlines.get(row.domain);
      return m ? join([m.program,m.catalog_year || 'Year unrecorded',m.total]) :
        [...new Set(rules(row).map(r=>join([r.program,r.catalog_year])))].join(' / ');
    };
    const options = [['','Select a school'],...schools.map(s=>[s.domain,s.school])];
    const states = [...new Set([...schools,...allGaps].map(r=>r.state))].sort();

    function sourceStatus(url) {
      const s = checks.get(url.split('#')[0]);
      return s?.observation==='philosophy-text' ? '' :
        '<p class="small ph-alert">Automated revisit could not confirm page text'+(s?' (HTTP '+esc(s.http)+')':'')+'.</p>';
    }
    function card(row) {
      const m = outlines.get(row.domain);
      const units = row.unitid.split('|').map(k=>unit.get(k)).filter(Boolean);
      const courses = data.courses.filter(c=>c.school===row.school && c.kind==='offering' &&
        data.work(c.id).some(r=>['scheduled','required'].includes(r.status)));
      const matches = courses.filter(c=>data.linksToRules(c.id).some(majorRule));
      const list = matches.map(c=>'<li>'+link(join([c.code,c.term]),'philosophy/'+c.id,'textlink')+
        ' · '+esc([...new Set(data.linksToRules(c.id).filter(majorRule).map(r=>r.rule))].join(', '))+'</li>').join('');
      return '<article class="ph-program"><p class="overline">'+esc(join([row.state,caption(row),tag(row)]))+
        '</p><h2>'+esc(row.school)+'</h2>'+
        (m?'<p>'+esc(join([m.program,m.catalog_year || 'Year unrecorded']))+'</p><dl>'+
          fields.filter(([key])=>m[key]).map(([key,title])=>'<dt>'+title+'</dt><dd>'+esc(m[key])+'</dd>').join('')+
          '</dl>'+external(m.locator,m.source_url,'textlink')+sourceStatus(m.source_url):
          rules(row).map(r=>renderRule(r)+sourceStatus(r.source_url)).join(''))+
        '<div class="ph-rule"><strong>Assigned readings</strong><p>'+
        (row.origin==='outline'?'Outside the original syllabus search.':
          courses.length?link(row.assignments+' records in '+courses.length+' documents','philosophy/school/'+row.domain,'textlink'):
          'No dated assignments recovered.')+'</p>'+
        (list?'<p class="small">Course numbers also found in the major rules. Check year and track.</p><ul>'+list+'</ul>':'')+
        '</div>'+(units.length?'<details class="fold"><summary>Federal reporting units</summary>'+
        units.map(u=>'<p>'+esc(join([u.institution,u.unitid]))+'</p>'+
          ['2024','2025'].map(y=>'<p class="small">'+y+' · First majors '+(u['first'+y]||'—')+
            ' · Second majors '+(u['second'+y]||'—')+'</p>').join('')).join('')+
          '<p class="small">A dash means no qualifying row.</p></details>':'')+'</article>';
    }
    content.innerHTML = '<div class="ph-view">'+link('‹ Philosophy readings','philosophy','textlink')+
      '<div class="subhead"><p class="kicker">Blackball · Undergraduate majors</p><h1>Philosophy curricula</h1>'+
      '<p class="sub">'+schools.length+' schools with major requirements. '+outlines.size+' program outlines and '+
      (schools.length-outlines.size)+' schools with selected rules.</p>'+
      '<p>Compare the logic, history and seminar requirements at two schools. Older catalogs and specialized tracks are included. '+
      indexed+' schools rely on indexed excerpts alone.</p></div>'+
      '<details class="fold"><summary>Coverage, sources and downloads</summary>'+
      '<p>Of '+total+' US reporting units with philosophy bachelor’s completions, '+(total-gaps)+' have a major rule here. '+
      gaps+' still need one. The federal count includes first and second majors in either 2024 or 2025, across 50 states and DC. '+
      'One curriculum can serve two reporting units. Some schools fall outside this comparison.</p>'+
      '<p>Program outlines summarize a route. Selected rules preserve individual observations from the 167-school syllabus search. '+
      'Unlisted conditions remain unknown. A catalog does not tell us what a professor assigned. '+
      'Official links may have changed. Revisit results describe the automated check only.</p>'+
      '<p>'+external('Review the method and crosswalk','https://github.com/bl4ckb4ll/blackball/tree/695cd515e83f237dc448da1639da0d8319a0706e/education/philosophy/curricula','textlink')+'</p><div class="sourceLine">'+
      ['majors','programs','index','frame','gaps','sourcesCatalog'].map(n=>'<a href="data/philosophy-'+n+'.tsv" download>'+n+'.tsv</a>').join(' ')+'</div></details>'+
      '<div class="ph-pair">'+[0,1].map(n=>select('ph-side-'+n,'School '+(n+1),options.filter(([id])=>!id||id!==chosen[1-n]?.domain),chosen[n]?.domain||'')).join('')+
      '</div>'+(chosen.length?'<div class="ph-pair">'+chosen.map(card).join('')+'</div>'+link('Clear comparison',route(),'textlink'):'')+
      '<h2>Find a school</h2><div class="ph-controls"><label class="searchbox"><span class="sr-only">Search majors</span>'+
      '<input type="search" id="ph-find" placeholder="School, topic or course" value="'+esc(filters.query)+'"></label>'+
      select('ph-state','State',[['','All states'],...states.map(s=>[s,s])],filters.state)+
      select('ph-evidence','Evidence',[['all','All major requirements'],['outline','Program outlines'],['history','Selected rules'],
        ['dated','Outlines with a year'],['undated','Outlines without a year'],
        ['direct','Direct sources'],['indexed','Indexed only'],['linked','Major codes with readings'],['gap','Missing major rules'],['zero','Gaps with zero awards']],filters.scope)+
      '</div><p id="ph-total" class="small" role="status"></p><div id="ph-list"></div></div>';

    function refresh() {
      const gap = ['gap','zero'].includes(filters.scope);
      const terms = keyText(filters.query).split(' ').filter(Boolean);
      const results = (gap ? allGaps : schools).filter(r=>{
        if (filters.state && r.state!==filters.state) return false;
        if (gap && (r.status==='zero') !== (filters.scope==='zero')) return false;
        if (!gap) {
          const m = outlines.get(r.domain);
          const date = m ? (m.catalog_year ? 'dated' : 'undated') : '';
          if (!['all',r.support,r.origin,date,Number(r.linked_documents)?'linked':''].includes(filters.scope)) return false;
        }
        if (!terms.length) return true;
        const parts = gap ? [r.institution,r.domain,r.unitid] :
          [r.school,r.domain,r.unitid,...rules(r).flatMap(m=>[m.program,m.codes,m.note,m.catalog_year]),
            ...Object.values(outlines.get(r.domain)||{})];
        const words = keyText(parts.join(' '));
        return terms.every(t=>words.includes(t));
      });
      document.querySelector('#ph-total').textContent=results.length+(gap?' reporting units':' schools');
      const list = document.querySelector('#ph-list');
      list.innerHTML = results.slice(0,filters.limit).map(r=>{
        if (gap) return '<div class="ph-rule"><strong>'+esc(r.institution)+'</strong><p class="small">'+
          esc(join([r.state,r.unitid,r.domain,r.reason,r.status.replace('_',' ')]))+'</p></div>';
        const pick = chosen.length===1 && r.domain!==chosen[0].domain ? chosen[0].domain : '';
        return '<article class="ph-rule"><p class="overline">'+esc(join([r.state,caption(r),tag(r)]))+
          '</p><h3>'+link(r.school,route(r.domain),'textlink')+'</h3><p>'+esc(labels(r))+'</p>'+
          (pick?link('Compare with '+chosen[0].school,route(pick,r.domain),'textlink'):'')+'</article>';
      }).join('') || '<p>Try a different term or state.</p>';
      if (results.length>filters.limit) {
        list.insertAdjacentHTML('beforeend','<button class="btn soft" id="ph-next">Show more</button>');
        document.querySelector('#ph-next').onclick=()=>{filters.limit+=30; refresh();};
      }
    }
    for (const [id,key] of [['ph-find','query'],['ph-state','state'],['ph-evidence','scope']]) {
      document.getElementById(id).addEventListener(key==='query'?'input':'change',e=>{
        filters[key]=e.target.value;
        filters.limit=30;
        refresh();
      });
    }
    for (const n of [0,1]) {
      document.querySelector('#ph-side-'+n).onchange=()=>{
        location.hash=route(...[0,1].map(i=>document.querySelector('#ph-side-'+i).value));
      };
    }
    refresh();
  }
  return {show};
})();
