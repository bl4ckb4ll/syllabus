// Package the same static Reading Room for offline browsing. External sources,
// recordings, bookstore searches and SMS drafts remain user-initiated links.
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const output = process.argv[2];
const curricula = process.argv[3] === '--curricula';
const philosophy = curricula || process.argv[3] === '--philosophy';
assert.ok(output?.endsWith('.html'), 'Provide an output .html path');
const web = new URL('../../web/', import.meta.url);
const read = name => readFileSync(new URL(name, web), 'utf8');
const types = {jpg:'image/jpeg',webp:'image/webp',png:'image/png',ttf:'font/ttf'};
function embed(name) {
  const bytes = readFileSync(new URL('assets/' + name, web));
  return 'data:' + types[name.split('.').at(-1)] + ';base64,' + bytes.toString('base64');
}
const files = {};
for (const [dir, ext] of [['data','.tsv'],['text','.json']]) {
  for (const file of readdirSync(new URL(dir + '/', web)).filter(name => name.endsWith(ext))) {
    files[dir + '/' + file] = read(dir + '/' + file);
  }
}
const script = [];
const html = read('index.html').replace(/<link rel="preload"[^>]+>/g, '')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, path) =>
    '<style>' + read(path).replace(/assets\/([\w-]+\.ttf)/g, (_, name) => embed(name)) + '</style>')
  .replace(/<script defer src="([^"]+)"><\/script>/g, (_, path) => { script.push(path); return ''; })
  .replace('<title>Blackball · Reading room</title>', philosophy ?
    '<title>Blackball · Philosophy</title>' : '<title>Blackball · History majors</title>');
const images = Object.fromEntries(readdirSync(new URL('assets/', web))
  .filter(name => /\.(png|jpg|webp)$/.test(name)).map(name => [name, embed(name)]));
const source = script.map(read).join('\n').replace('src="assets/${img}"', 'src="${offlineImages[img]}"')
  .replace('src="assets/douglass.jpg"', 'src="${offlineImages[\'douglass.jpg\']}"')
  .replace("location.hash.replace(/^#/,'')", "(location.hash || '#" +
    (curricula ? 'philosophy/curricula' : philosophy ? 'philosophy' : 'degree-path') + "').replace(/^#/,'')");
const licenses = ['instrument', 'dmsans'].map(font => read('assets/' + font + '-license.txt'));
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const inline = [
  '<script type="application/json" id="font-licenses">' + json(licenses) + '</script>',
  '<script>', '(() => {', '"use strict";',
  'const offlineImages = ' + json(images) + ';',
  'const embedded = ' + json(files) + ';',
  'document.addEventListener("click", event => {',
  '  const anchor = event.target.closest("a[download]");',
  '  const path = anchor?.getAttribute("href");',
  '  if (!path || !Object.hasOwn(embedded,path)) return;',
  '  event.preventDefault();',
  '  const link = document.createElement("a");',
  '  link.download = path.split("/").pop();',
  '  link.href = URL.createObjectURL(new Blob([embedded[path]], {type:"text/plain;charset=utf-8"}));',
  '  link.click(); setTimeout(()=>URL.revokeObjectURL(link.href),30000);',
  '});',
  'async function fetch(path) {',
  '  if (!Object.hasOwn(embedded, path)) throw Error("Online service unavailable in the downloaded edition.");',
  '  return {ok:true, text:async () => embedded[path], json:async () => JSON.parse(embedded[path])};',
  '}',
  source.replace(/<\/script/gi, '<\\/script'), '})();', '</script>'
].join('\n');
writeFileSync(output, html.replace('</body>', () => inline + '</body>'), {flag:'wx'});
