// Discover public Simple Syllabus reading *candidates*. Keep calendar evidence
// (including rereadings) separate from purchased materials for human review.
// node discover-history-syllabi.mjs miami --section 'HST 362 A'
// node discover-history-syllabi.mjs fsu --section 'AMH 2010 0005' --save /tmp/fsu
// node discover-history-syllabi.mjs usf --term 'Spring 2027' --list
// Use --offline DIR instead of --save DIR to replay the same selection.
import {createHash} from 'node:crypto';
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';

const subjects = ['AMH', 'ASH', 'EUH', 'HIS', 'WOH', 'LAH', 'AFH'];
const schools = {
  miami: {host: 'syllabus.miamioh.edu', term: 'Fall Semester 2026-27', subjects: ['HST']},
  fsu: {host: 'fsu.simplesyllabus.com', term: '2026 Fall', subjects},
  usf: {host: 'usf.simplesyllabus.com', term: 'Fall 2026', subjects, department: 'AC.HTY'}
};
const compact = s => s.replace(/\s+/g, ' ').trim();
const entities = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—'};

function plain(html) {
  return compact(html.replace(/<[^>]*>/g, ' ').replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (raw, key) => {
    if (!key.startsWith('#')) return entities[key] ?? raw;
    const n = /^#x/i.test(key) ? parseInt(key.slice(2), 16) : Number(key.slice(1));
    return n <= 0x10ffff ? String.fromCodePoint(n) : raw;
  }));
}

// Simple Syllabus lists store an entire bibliographic record in one cell
// container. The same templates also allow tables and free-form paragraphs.
export function candidates(html) {
  const parts = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .split(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i);
  if (parts.length === 1) throw Error('No syllabus headings in document');
  const result = [];
  for (let i = 1; i < parts.length; i += 2) {
    const heading = plain(parts[i]), body = parts[i + 1];
    const instructor = /^Instructor Information$/i.test(heading);
    if (!instructor && !/readings?|texts?|materials|calendar|schedule|topical outline|bibliography/i.test(heading)) continue;
    const items = [...body.matchAll(/<app-heading-cell-container\b[^>]*>([\s\S]*?)<\/app-heading-cell-container>/gi)];
    if (items.length || instructor) {
      for (const [j, item] of items.entries()) {
        const cells = [...item[1].matchAll(/<app-heading-cell(?:\s[^>]*)?>([\s\S]*?)<\/app-heading-cell>/gi)]
          .map(cell => plain(cell[1])).filter(Boolean);
        // The first cell holds the instructor name. Skip email and office details.
        const candidate = instructor ? cells[0] : cells.join(' | ');
        if (candidate && !(instructor && candidate.includes('@')))
          result.push({heading, locator: 'item ' + (j + 1), candidate});
      }
      continue;
    }
    // Preserve a calendar row as a unit, including the week and topic.
    const blocks = body.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, row => '\n' + plain(row) + '\n')
      .replace(/<\/(?:p|li|div|h[3-6])>|<br\b[^>]*>/gi, '\n')
      .split('\n').map(plain).filter(Boolean);
    let when = '';
    for (const [j, candidate] of blocks.entries()) {
      const date = candidate.match(/^(?:week\s+\d+(?:[-–]\d+)?|(?:[A-Z][a-z]*\.?\s+)?(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2}|[A-Z]{1,3}\s+\d{1,2}\/\d{1,2})\b/i);
      if (date) when = date[0];
      const locator = [when, 'block ' + (j + 1)].filter(Boolean).join(', ');
      result.push({heading, locator, candidate});
    }
  }
  return result;
}

export async function discover(school, options, get) {
  if (!Object.hasOwn(schools, school)) throw Error('Choose miami, fsu or usf');
  const config = schools[school], base = 'https://' + config.host + '/api2/';
  const term = options.term ?? config.term;
  const keys = config.department ? [config.department] : config.subjects.filter(prefix =>
    !options.section || options.section.startsWith(prefix + ' '));
  const sections = new Map();
  for (const key of keys) {
    const query = config.department ? 'search' : 'subject_name';
    const seen = new Set();
    for (let page = 0; ; page++) {
      const params = new URLSearchParams({[query]: key, page, page_size: 500});
      const index = base + 'doc-library-search?' + params;
      const {items, pagination, sys} = JSON.parse(await get(index, school + '-' + key + '-' + page + '.json'));
      if (sys?.success === false || !Array.isArray(items) || !Number.isInteger(pagination?.total) ||
          items.length !== pagination.returned || pagination.page !== page)
        throw Error('Invalid or incomplete public index ' + index);
      const before = seen.size;
      for (const item of items) {
        if (!/^[a-z0-9_-]+$/i.test(item.code ?? '')) throw Error('Invalid document code in ' + index);
        seen.add(item.code);
        if (item.visibility !== 'general_public' || item.family_name !== 'syllabus' || item.term_name !== term) continue;
        const section = compact(item.title);
        const match = section.match(/^([A-Z]+) ([1-4]\d{2,3})[A-Z]*\b/);
        if (!match || !config.subjects.includes(match[1]) || options.section && section !== options.section) continue;
        sections.set(item.code, {term, section, title: item.sub_title, index,
          source: base + 'doc-html/' + item.code});
      }
      if (seen.size === pagination.total) break;
      if (seen.size === before || seen.size > pagination.total) throw Error('Incomplete pagination at ' + index);
    }
  }
  if (!sections.size) throw Error('No matching public sections for ' + term + ' ' + (options.section || ''));
  const rows = [];
  for (const [code, info] of sections) {
    if (options.list) { rows.push(info); continue; }
    const bytes = await get(info.source, school + '-' + code + '.html');
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const hits = candidates(bytes.toString());
    if (!hits.length) hits.push({candidate: 'No matching heading content. Review the source.'});
    for (const hit of hits) rows.push({...info, sha256, ...hit});
  }
  return rows;
}

async function main() {
  const {positionals, values} = parseArgs({allowPositionals: true, options: {
    term: {type: 'string'}, section: {type: 'string'}, list: {type: 'boolean'},
    save: {type: 'string'}, offline: {type: 'string'}
  }});
  if (positionals.length !== 1 || values.save && values.offline)
    throw Error('Usage: node discover-history-syllabi.mjs miami|fsu|usf [--term TERM] [--section SECTION] [--list] [--save DIR | --offline DIR]');
  if (values.save) await mkdir(values.save, {recursive: true});
  const rows = await discover(positionals[0], values, async (url, filename) => {
    if (values.offline) return readFile(resolve(values.offline, filename));
    const response = await fetch(url, {signal: AbortSignal.timeout(45000), redirect: 'error'});
    if (!response.ok) throw Error(response.status + ' ' + url);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (values.save) await writeFile(resolve(values.save, filename), bytes);
    return bytes;
  });
  const fields = ['term', 'section', 'title', 'index', 'source'];
  if (!values.list) fields.push('sha256', 'heading', 'locator', 'candidate');
  console.log(fields.join('\t'));
  for (const row of rows) console.log(fields.map(field => compact(row[field] ?? '')).join('\t'));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
