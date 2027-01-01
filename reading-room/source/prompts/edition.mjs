// Portable edition of the same comparison, with the sources left online.
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {table,verify,web} from './evidence.mjs';

const text = path=>web(path).toString('utf8');
const html = value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function edition() {
  const {rows,docs}=verify();
  const data={prompts:rows,'prompt-documents':docs};
  for(const name of ['prompt-courses','prompt-schedule','syllabi','prompt-pairs']) data[name]=table(name);
  const fallback=rows.map(row=>{
    const c=data['prompt-courses'].find(c=>c.id===row.course);
    const d=docs.find(d=>d.id===row.document);
    return `<article class="prompt-card"><p class="overline">${html(row.kind)} · ${html(row.extent)}</p>
      <h3>${html(row.subject)}</h3><p>${html([c.school,c.code,c.term,c.instructor,c.level].join(' · '))}</p>
      ${row.wording ? '<blockquote>'+html(row.wording)+'</blockquote>' : '<p>Question text unavailable</p>'}
      ${row.note?'<p>Blackball · '+html(row.note)+'</p>':''}
      <p class="small"><a class="textlink" href="${html(row.source)}">${html(row.assignment)}</a> · ${html(row.locator)}</p>
      <p class="small">${html(d.access)} · ${html(d.date)} · ${html(d.sha256 || d.status)}</p></article>`;
  }).join('');
  const styles=text('style.css').replace(/assets\/(instrument|dmsans)\.ttf/g,path=>'data:font/ttf;base64,'+web(path).toString('base64'));
  const licenses=['instrument','dmsans'].map(name=>text('assets/'+name+'-license.txt')).join('\n');
  // Share the Reading Room's pure formatting functions without booting the shelf.
  const lines=text('app.js').split('\n');
  const helpers=['esc','keyText','byId','safeURL','external','link','select','schoolName'].map(name=>{
    const line=lines.find(l=>l.startsWith('const '+name+' = '));
    assert.ok(line?.endsWith(';'),'Expected a formatting helper for '+name);
    return line;
  }).join('\n');
  const embedded=JSON.stringify(data).replaceAll('<','\\u003c');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Instructor assignments · Blackball</title>
<style>/* ${licenses} */
${styles}
</style></head><body>
<header class="masthead"><div class="wrap mast-inner">
<a class="brand" href="#prompts"><span class="brandmark" aria-hidden="true"></span><b>Blackball</b></a>
<span class="brand-section">Reading room</span>
<nav aria-label="Browse"><a href="#prompts">Assignments</a><a href="#prompts/guides">Course guides</a></nav>
</div></header>
<main id="content" class="wrap" tabindex="-1"><noscript><h1>Instructor assignments</h1>
<p>Only quotations transcribe course materials. Each record is a selection. See
<a href="https://ocw.mit.edu/terms/">MIT OpenCourseWare</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
and <a href="https://oyc.yale.edu/terms">Open Yale Courses</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0</a>.</p>
${fallback}</noscript></main>
<footer class="wrap footer">Blackball · 25 December 2026 <a href="https://github.com/bl4ckb4ll/syllabus">Syllabus project ↗</a></footer>
<script>
'use strict';
${helpers}
const promptEdition=${embedded};
const content=document.querySelector('#content');
const fetchTable=async name=>[name,promptEdition[name]];
let routeToken=0;
${text('prompts.js')}
function render() {
  const [,id='',right='']=location.hash.slice(1).split('/');
  promptUI.show(id,right,++routeToken);
  window.scrollTo(0,0);
  if (routeToken>1) content.focus({preventScroll:true});
}
window.addEventListener('hashchange',render);
render();
</script></body></html>\n`;
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if (!process.argv[2]?.endsWith('.html')) throw Error('Supply a new .html filename');
  writeFileSync(process.argv[2],edition(),{flag:'wx'});
}
