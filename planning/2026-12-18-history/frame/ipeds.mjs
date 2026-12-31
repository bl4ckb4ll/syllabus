// Join NCES directory rows with six-digit CIP 54 bachelor's completions.
// Read IPEDS.md before refreshing a release. No live access unless --fetch.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const historyCodes = new Map([
  ['54.0101', 'History, General'],
  ['54.0102', 'American History (United States)'],
  ['54.0103', 'European History'],
  ['54.0104', 'History and Philosophy of Science and Technology'],
  ['54.0105', 'Public/Applied History'],
  ['54.0106', 'Asian History'],
  ['54.0107', 'Canadian History'],
  ['54.0108', 'Military History'],
  ['54.0199', 'History, Other']
]);

const years = [2024, 2025];
const states = new Set(('AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS ' +
  'MT NC ND NE NH NJ NM NV NY OH OK OR PA RI SC SD TN TX UT VA VT WA WI WV WY').split(' '));
const otherPlaces = new Set(['AS','GU','MP','PR','VI','FM','MH','PW']);
const order = ['first', 'second_only', 'zero', 'no_row'];
const requiredHD = ['UNITID','INSTNM','STABBR','WEBADDR','CITY','SECTOR','CYACTIVE','ICLEVEL'];
const requiredC = ['UNITID','CIPCODE','MAJORNUM','AWLEVEL','XCTOTALT','CTOTALT'];

// The pinned CSVs use one physical line per record and occasional CSV quotes.
function fields(line) {
  if (!line.includes('"')) return line.split(',');
  const parts = [];
  let quoted = false, cell = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted && ch === '"' && line[i + 1] === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === ',' && !quoted) { parts.push(cell); cell = ''; }
    else cell += ch;
  }
  assert.ok(!quoted, 'Incomplete CSV record');
  return parts.concat(cell);
}

function* records(text, required) {
  const lines = text.trim().split(/\r?\n/);
  const header = fields(lines[0]);
  const indexes = required.map(name => {
    const index = header.indexOf(name);
    assert.ok(index >= 0 && header.lastIndexOf(name) === index, 'Missing or repeated ' + name);
    return index;
  });
  for (let i = 1; i < lines.length; i++) {
    const cells = fields(lines[i]);
    assert.equal(cells.length, header.length, 'Column count at CSV line ' + (i + 1));
    yield indexes.map(index => cells[index].trim());
  }
}

function host(website) {
  if (!website) return '';
  const site = new URL(/^https?:\/\//i.test(website) ? website : 'https://' + website);
  return site.hostname.replace(/^www\./, '').toLowerCase();
}

export function projectHistory(directory, completions) {
  const institutions = new Map();
  for (const [unitid, institution, state, website, city, sector, active, level] of records(directory, requiredHD)) {
    assert.match(unitid, /^\d{6}$/);
    assert.ok(!institutions.has(unitid), 'Duplicate directory UNITID ' + unitid);
    assert.ok(states.has(state) || otherPlaces.has(state), 'Unknown location ' + state);
    institutions.set(unitid, {unitid, institution, state, website, domain:host(website),
      first:0, second:0, status:'no_row', general:0, specialized:0, city, sector, active, level, reported:[]});
  }
  const seen = new Set();
  for (const [id, cip, major, level, flag, count] of records(completions, requiredC)) {
    if (level !== '5' || !/^54\.\d{4}$/.test(cip)) continue;
    assert.ok(historyCodes.has(cip), 'Review new history classification ' + cip);
    assert.match(major, /^[12]$/);
    assert.equal(flag, 'R', 'Review imputation or missing value for ' + id + ' ' + cip);
    assert.match(count, /^\d+$/);
    const key = [id,cip,major].join(':');
    assert.ok(!seen.has(key), 'Duplicate completion ' + key);
    seen.add(key);
    const school = institutions.get(id);
    assert.ok(school, 'Missing directory UNITID ' + id);
    school.reported.push([cip,major,count].join(':'));
    if (major === '1') {
      school.first += Number(count);
      school[cip === '54.0101' ? 'general' : 'specialized'] += Number(count);
    } else school.second += Number(count);
  }
  for (const row of institutions.values()) {
    row.status = row.first ? 'first' : row.second ? 'second_only' : row.reported.length ? 'zero' : 'no_row';
    row.reported = row.reported.join('|') || '-';
  }
  return [...institutions.values()];
}

// Count an institution once over multiple years. A positive first major in
// either year dominates a second major, which dominates an explicit zero.
export function summarize(rows) {
  const ids = new Map(), general = new Set();
  for (const row of rows) {
    assert.ok(order.includes(row.status));
    const previous = ids.get(row.unitid) ?? 'no_row';
    if (+row.general > 0) general.add(row.unitid);
    ids.set(row.unitid, order[Math.min(order.indexOf(previous), order.indexOf(row.status))]);
  }
  const totals = {directory:ids.size, first:0, second_only:0, zero:0, no_row:0};
  for (const status of ids.values()) totals[status]++;
  return {...totals, any:ids.size - totals.no_row, general:general.size, specialized_only:totals.first - general.size};
}

function tsv(rows) {
  const columns = Object.keys(rows[0]);
  return [columns.join('\t'), ...rows.map(row => columns.map(k => {
    assert.ok(!/[\t\r\n]/.test(row[k]), k + ' contains a field break');
    return row[k];
  }).join('\t'))].join('\n') + '\n';
}

export function verify(bytes, length, hash, label) {
  assert.equal(bytes.length, Number(length), label + ' byte count changed');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, label + ' SHA-256 changed');
}

function manifest() {
  const file = new URL('./ipeds-sources.tsv', import.meta.url);
  const [names,...lines] = readFileSync(file,'utf8').trimEnd().split(/\r?\n/);
  const header = names.split('\t');
  return lines.map(line => {
    const cells = line.split('\t');
    assert.equal(cells.length, header.length);
    const item = Object.fromEntries(header.map((name,i) => [name,cells[i]]));
    assert.match(item.url, /^https:\/\/nces\.ed\.gov\/ipeds\/complete-data-files\/(?:HD|C)\d{4}(?:_A)?(?:_Dict)?\.zip$/);
    assert.match(item.member, /^(hd|c)\d{4}(_a)?(_rv)?\.(csv|xlsx)$/);
    return item;
  });
}

async function acquire(cache, entries) {
  mkdirSync(cache, {recursive:true});
  for (const entry of entries) {
    const file = join(cache, basename(entry.url));
    if (existsSync(file)) {
      verify(readFileSync(file), entry.zip_bytes, entry.zip_sha256, file);
      continue;
    }
    const response = await fetch(entry.url, {redirect:'error', signal:AbortSignal.timeout(90000)});
    if (!response.ok) throw Error(entry.url + ' HTTP ' + response.status);
    const bytes = Buffer.from(await response.arrayBuffer());
    verify(bytes, entry.zip_bytes, entry.zip_sha256, file);
    writeFileSync(file, bytes, {flag:'wx'});
  }
}

function member(cache, entry) {
  const file = join(cache, basename(entry.url));
  verify(readFileSync(file), entry.zip_bytes, entry.zip_sha256, file);
  // C2024_A.zip also contains the unrevised file. Never concatenate them.
  const bytes = execFileSync('unzip', ['-p', resolve(file), entry.member], {maxBuffer:64*1024*1024});
  verify(bytes, entry.member_bytes, entry.member_sha256, entry.member);
  return bytes;
}

async function main([mode, cache, output, ...extra]) {
  const entries = manifest();
  if (mode === '--fetch' && cache && !output) return acquire(cache, entries);
  assert.ok(['--write','--check'].includes(mode) && cache && output && !extra.length,
    'node ipeds.mjs --fetch CACHE or node ipeds.mjs --write|--check CACHE TABLES');
  const staged = [];
  for (const year of years) {
    const sources = entries.filter(r => +r.year === year);
    const data = Object.fromEntries(sources.map(r => [r.role,member(cache,r)]));
    assert.equal(Object.keys(data).length, 4);
    const rows = projectHistory(data.directory.toString('utf8'), data.completions.toString('utf8'));
    staged.push({year,rows,content:tsv(rows)});
  }
  if (mode === '--write') mkdirSync(output, {recursive:true});
  for (const {year,content} of staged) {
    const path = join(output, 'institutions' + year + '.tsv');
    if (mode === '--write') writeFileSync(path, content);
    else assert.ok(readFileSync(path,'utf8') === content, 'Projection differs from ' + path);
  }
  const summary = [...staged, {year:'union',rows:staged.flatMap(r => r.rows)}].flatMap(({year,rows}) =>
    [{year, area:'all', ...summarize(rows)}, {year,area:'states_dc',...summarize(rows.filter(r => states.has(r.state)))}]);
  process.stdout.write(tsv(summary));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
