// Host-constrained public web search. Use a separate adapter for each provider.
// A group with a result never implies a hit for every host in that group.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {root, rows, table} from '../../../reading-room/source/history/intake.mjs';

const here = 'planning/2026-12-18-history/';
export const query = 'undergraduate history course syllabus HIST required readings textbook weekly assignments';
export const size = 8;
export function domainGroups() {
  const all = [2024,2025].flatMap(y => rows(here + 'frame/institutions' + y + '.tsv'));
  const ids = new Set(all.filter(r => r.status !== 'no_row').map(r => r.unitid));
  const hosts = [...new Set(all.filter(r => ids.has(r.unitid)).map(r => r.domain).filter(Boolean))].sort();
  const groups = [];
  for (let i = 0; i < hosts.length; i += size) {
    groups.push({batch:'b' + String(1 + i / size).padStart(3, '0'), domains:hosts.slice(i, i + size)});
  }
  return groups;
}

export function matchHost(link, domains) {
  let address;
  try { address = new URL(link); } catch { return; }
  if (!/^https?:$/.test(address.protocol) || address.username || address.password || /[\s<>"]/.test(link)) return;
  const host = address.hostname;
  return domains.filter(d => host === d || host.endsWith('.' + d)).sort((a,b) => b.length - a.length)[0];
}

// Short snippets are used only for triage. Keep the matched signals and URL.
export function signals(title, url, snippet) {
  const h = (title + ' ' + url + ' ' + snippet.replace(query,'')).toLowerCase();
  const history = /\bhist(?:ory|[a-z]?\s*\d{2,})\b|\bhis[ts]?\s*[-._]?\s*\d{2,}|\/hist(?:ory)?\//.test(h);
  const syllabus = /syllab|course outline|course schedule/.test(h);
  let decoded = h;
  try { decoded = decodeURIComponent(h); } catch {}
  const course = /\b(?:hist[a-z]?|his|amh|woh|hsta|hstr|historia|euh|hst|hy)\s*[-._:]?\s*[0-9]{2,4}\b/i.test(decoded);
  const terms = /required (?:books|texts|readings|materials)|weekly (?:assignments|schedule|readings)|readings for|course readings|textbooks? (?:and|for)|required (?:course )?textbook|books for purchase/.test(h);
  const lead = /syllab|course.outline/i.test(title + ' ' + url) && /hist(?:ory|[a-z]?[._%0-9 /-])|\bhis\b|history/i.test(h);
  if (!history || !(lead || syllabus || (course && terms))) return '';
  return [lead && 'url', 'history', syllabus && 'syllabus', course && 'course', terms && 'reading'].filter(Boolean).join('|');
}

export async function searchGroup({batch, domains}, search) {
  const results = await search({q:query, domains, n_results:18, n_tokens:4600});
  const hits = [];
  let matched = 0;
  for (const {title, url: link, snippet} of results) {
    const url = link.split('#')[0];
    const domain = matchHost(url, domains);
    if (!domain) continue;
    matched++;
    const signal = signals(title, url, snippet);
    if (signal) hits.push({batch,domain,signal,url});
  }
  return {batch, domains:domains.join('|'), returned:results.length, matched, hits};
}

export function sample(hits) {
  const byURL = new Map();
  for (const {domain,signal,url} of hits) {
    let addr;
    try { addr = decodeURIComponent(url).toLowerCase(); } catch { continue; }
    if (url.includes('?') || !addr.startsWith('https://') || !addr.endsWith('.pdf') || !domain.endsWith('.edu')) continue;
    // Skip many out-of-scope listings and departments reviewed in separate passes.
    if (/precollege|uschool|handbook|highschool|catalog|template|course[-_]program|[.]gc[.]cuny|grinnell.edu|syllabi.famu|fsu.edu|mit.edu|yale.edu|usf.edu|reed.edu|uchicago.edu|olemiss.edu|miamioh.edu|umich.edu|wisc.edu|testbank|evaluation|bulletin|senate|admissions/.test(addr)) continue;
    const code = /(?:hist[ar]?|his|history|hst|hstr|amh)[ ._/-]*(?:[a-z]{0,2}[ ._-]*)?[1-4]\d{1,3}\b/i.test(addr);
    if (!code && !(/syllab|syll-|syl_/i.test(addr) && signal.includes('course'))) continue;
    let score = (code ? 4 : 0) + (signal.includes('reading') ? 4 : 0) + (/syllab/.test(addr) ? 2 : 0);
    if (/202[3-6]|f2[34-6]|s2[34-6]/.test(addr)) score += 2;
    if (/courseobjectives|proposal|syllabus.examples|model|graduate[ -]|sample|hon37|classics/.test(addr)) score -= 8;
    if (score < 2 || byURL.get(url)?.score >= score) continue;
    const id = createHash('sha256').update(url).digest('hex').slice(0,12);
    byURL.set(url, {id,domain,score,url});
  }
  const counts = new Map();
  const sorted = [...byURL.values()].sort((a,b) => b.score - a.score || a.url.localeCompare(b.url, 'en'));
  return sorted.filter(r => {
    const next = 1 + (counts.get(r.domain) || 0);
    counts.set(r.domain, next);
    return next <= 3;
  });
}

export function verify() {
  const dir = here + 'discovery/';
  const groups = domainGroups();
  const batches = rows(dir + 'batches.tsv');
  const hits = rows(dir + 'hits.tsv');
  assert.deepEqual(batches.map(b => [b.batch,b.domains]),groups.map(b => [b.batch,b.domains.join('|')]));
  for (const b of batches) assert.ok(b.status === 'returned' && +b.matched <= +b.returned && +b.matched > 0);
  const domains = new Map(groups.map(b => [b.batch,b.domains]));
  for (const h of hits) assert.equal(matchHost(h.url, domains.get(h.batch)), h.domain);
  const expected = table(['id','domain','score','url'], sample(hits));
  assert.equal(readFileSync(new URL(dir + 'sample.tsv',root),'utf8'), expected);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] || 'check';
  if (mode === 'queries') {
    console.log('batch\tdomains\tquery');
    for (const g of domainGroups()) console.log([g.batch,g.domains.join('|'),query].join('\t'));
  } else if (mode === 'sample') {
    process.stdout.write(table(['id','domain','score','url'],sample(rows(here+'discovery/hits.tsv'))));
  } else if (mode === 'check') verify();
  else throw Error('Choose queries, sample or check.');
}
