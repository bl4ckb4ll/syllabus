// Offline discovery from the department's public History course indexes.
// INPUTS.tsv specifies the original response bodies to place in the cache.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const here = name => new URL(name, import.meta.url);
const lines = file => readFileSync(here(file), 'utf8').trimEnd().split('\n').slice(1).map(line => line.split('\t'));
const compact = s => s.replaceAll(/<[^>]*>/g,' ').replaceAll(/&#(\d+);/g,(_,v) => String.fromCodePoint(+v))
  .replaceAll('&amp;', '&').replaceAll('&nbsp;', ' ').replace(/\s+/g, ' ').trim();

export function discover(xml, indexBodies) {
  const names = new Map();
  for (const [filename, html] of indexBodies) {
    for (const [,href,inner] of html.matchAll(/<a\b[^>]*?href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
      const title = compact(inner);
      if (!/^History [1-6]\d\d\b/i.test(title) || !href.startsWith('https://history.wisc.edu/')) continue;
      names.set(href.split('/').filter(Boolean).at(-1), {title,filename});
    }
  }
  const seen = new Set(), entries = [];
  for (const [,url] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const found = /^https:\/\/history\.wisc\.edu\/syllabi-library\/(?:[^/]+\/)?(history-([1-6]\d\d)(?:-[a-z0-9-]+)?)\/$/.exec(url);
    if (!found || seen.has(url)) continue;
    seen.add(url);
    const {title,filename} = names.get(found[1]) ?? {};
    entries.push(['HISTORY '+found[2],title || '',filename || '',url]);
  }
  return entries.sort((a,b) => a[3] < b[3] ? -1 : 1);
}

function replay(directory) {
  const verified = (file, hash) => {
    const body = readFileSync(join(directory, file));
    assert.equal(createHash('sha256').update(body).digest('hex'), hash, file);
    return body;
  };
  const inputs = new Map(lines('INPUTS.tsv').map(([file,url,hash]) => [file,verified(file,hash).toString()]));
  assert(inputs.get('sitemap.xml').includes('<loc>https://history.wisc.edu/wp-sitemap-posts-page-1.xml</loc>'));
  const pages = [...inputs].filter(([name]) => /^[1-6]00\.html$/.test(name));
  assert.equal(pages.length, 6);
  const rows = discover(inputs.get('pages.xml'), pages);
  const output = [['code','index_label','index_file','course_page'],...rows].map(row => row.join('\t')).join('\n')+'\n';
  if (process.argv.includes('--verify-pdfs')) {
    for (const [,id,code,,,,,url,hash] of lines('courses.tsv')) {
      const filename = new URL(url).pathname.split('/').at(-1);
      assert.equal(verified(filename, hash).subarray(0,5).toString(), '%PDF-', id);
      assert.ok(rows.some(r => r[0] === code), id);
    }
  }
  process.stdout.write(output);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) replay(process.argv[2]);
