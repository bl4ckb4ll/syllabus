// A single, reproducible document for both GitHub Pages and file:// previews.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const room = fileURLToPath(new URL('../../', import.meta.url));
const root = realpathSync(room);
const digest = (value, encoding = 'hex') => createHash('sha256').update(value).digest(encoding);
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');

// Review the code in the diff. Require a second, explicit review of changed data
// and font bytes, even when an upstream process generates them under old names.
const names = ['degree-paths','degree-path-courses','degree-path-readings','degree-path-gaps',
  'degree-path-copies','degree-path-links','degree-path-archive','history-coverage','history-index','history-majors','history-matches',
  'phone-links','phone-works',
  'essay-courses','essay-assignments','essay-readings','essay-questions','first-questions',
  'arts-courses','arts-readings','arts-regions','philosophy-courses','philosophy-readings',
  'philosophy-linked','prompt-courses','prompts','prompt-documents','prompt-schedule',
  'syllabi','prompt-pairs','courses','works','assignments'];
const fonts = ['instrument', 'dmsans'];
function bytes(name) {
  const path = join(root, name);
  assert.ok(lstatSync(path).isFile() && realpathSync(path) === path, 'Expected a regular input: '+name);
  return readFileSync(path);
}
const local = name => bytes('source/pages/'+name).toString('utf8');
const web = name => bytes('web/'+name).toString('utf8');

export function build() {
  const reviewed = new Map(local('reviewed.sha256').trimEnd().split('\n').map(line => {
    assert.match(line,/^[0-9a-f]{64}  (assets|data)\/[\w.-]+$/);
    const [hash,name] = line.split('  ');
    return [name,hash];
  }));
  function input(name) {
    const data = bytes('web/'+name);
    assert.equal(digest(data), reviewed.get(name), 'Unreviewed public input: '+name);
    reviewed.delete(name);
    return data;
  }
  const tables = Object.fromEntries(names.map(name =>
    [name,input('data/'+name+'.tsv').toString('utf8')]));
  const column = (table, key) => {
    const [header,...rows] = tables[table].trimEnd().split('\n');
    const index = header.split('\t').indexOf(key);
    assert.ok(index >= 0);
    return rows.map(line=>line.split('\t')[index]);
  };
  const licenses = fonts.map(font=>input('assets/'+font+'-license.txt').toString('utf8'));
  let css = web('style.css') + '\n' + local('catalog.css') + '\n' + web('try-class.css');
  for (const font of fonts) {
    const path = 'assets/'+font+'.ttf';
    assert.ok(css.includes(path));
    css = css.replace(path, 'data:font/ttf;base64,'+input(path).toString('base64'));
  }
  assert.equal(reviewed.size,0,'Unexpected public inputs');
  assert.doesNotMatch(css, /<\/style|@import|url\((?!'data:font\/ttf;base64,)/i);
  const js = ["'use strict';",web('book-access.js'),web('degree-paths.js'),
    web('course-index.js'),web('seminars.js'),web('try-class.js'),local('catalog.js')].join('\n');
  assert.doesNotMatch(js, /<\/script|\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB|sendBeacon)\b|\/api\//i);
  const fields = {
    css, js, jsHash:digest(js,'base64'), cssHash:digest(css,'base64'),
    licenses:json(licenses), data:json(tables),
    schools:new Set(column('degree-paths','school')).size,
    courses:new Set(column('degree-path-readings','course')).size,
    records:column('degree-path-readings','id').length.toLocaleString('en-US'),
    guide:'https://github.com/bl4ckb4ll/syllabus/blob/d5dcca61b7000ed20f2717aa8ffe086c362fc473/planning/2026-12-21-history/batch/README.md'
  };
  return local('index.html').replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    assert.ok(Object.hasOwn(fields,key),key);
    return fields[key];
  });
}

export function writeSite(directory) {
  const html = build();
  // Never mix output with a checkout, old release, user state or other files.
  mkdirSync(directory);
  writeFileSync(join(directory,'index.html'), html, {flag:'wx'});
  console.log(digest(html)+'  '+join(directory,'index.html'));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length,3,'Provide a new output directory');
  writeSite(process.argv[2]);
}
