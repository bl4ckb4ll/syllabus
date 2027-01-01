import {readFileSync, existsSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

const web = new URL('../web/', import.meta.url);
const dist = existsSync(web) ? web : new URL('../dist/', import.meta.url);
const bytes = name => readFileSync(new URL(name, dist));
function table(name) {
  const [header, ...lines] = bytes(name).toString('utf8').replace(/\r\n/g,'\n').replace(/\n+$/,'').split('\n');
  const keys = header.split('\t');
  return lines.map((line, index) => {
    const values = line.split('\t');
    assert.equal(values.length, keys.length, name + ' line ' + (index + 2));
    return Object.fromEntries(keys.map((key, i) => [key, values[i]]));
  });
}
const works = table('data/works.tsv');
const courses = table('data/courses.tsv');
const assignments = table('data/assignments.tsv');
const contexts = table('data/course-context.tsv');
const slots = table('data/slots.tsv');
const supplements = table('data/supplements.tsv');
const starts = table('data/reading-starts.tsv');
const copies = table('data/copies.tsv');
const recordings = table('data/recordings.tsv');
const tracks = table('data/tracks.tsv');
const mirrors = table('data/recording-mirrors.tsv');
const workIds = new Set(works.map(w => w.id));
const courseIds = new Set(courses.map(c => c.id));
assert.equal(workIds.size, works.length);
assert.equal(courseIds.size, courses.length);
const https = url => assert.equal(new URL(url).protocol, 'https:', url);
assert.deepEqual(new Set(contexts.map(c => c.id)), courseIds);
assert.equal(contexts.length, courseIds.size);
for (const c of courses) {
  const context = contexts.find(row => row.id === c.id);
  assert.ok(context.department && ['reviewed','unknown'].includes(context.status));
  if (context.status === 'unknown') {
    assert.ok(context.search);
    assert.ok(!assignments.some(a => a.course === c.id));
  } else {
    https(c.source);
  }
  https(c.listing);
  https(c.catalog);
  if (context.slot) assert.ok(slots.some(s => s.id === context.slot && s.school === c.school));
}
for (const slot of slots) {
  https(slot.rule_url);
  https(slot.term_url);
  const options = contexts.filter(row => row.slot === slot.id);
  assert.equal(options.length, 2, 'A two-section comparison needs both source lists');
  assert.ok(options.every(row => row.status === 'reviewed'));
}
for (const row of [...assignments, ...supplements]) {
  assert.ok(workIds.has(row.work) && courseIds.has(row.course));
  assert.ok(row.role && row.scope && row.locator);
  row.source.split('|').forEach(https);
}
for (const row of supplements) {
  assert.ok(assignments.some(a => a.work===row.parent && a.course===row.course));
  assert.ok(!assignments.some(a => a.work===row.work && a.course===row.course));
}
for (const start of starts) {
  assert.ok(assignments.some(a => a.work===start.work && a.course===start.course));
  assert.ok(copies.some(c => c.work===start.work && c.url===start.url));
}
for (const copy of [...copies, ...recordings]) {
  assert.ok(workIds.has(copy.work));
  https(copy.url);
  https(copy.evidence_url);
}
for (const work of works) {
  assert.ok(copies.some(c => c.work === work.id), 'Missing access route for ' + work.id);
}
const unique = rows => new Set(rows);
assert.equal(unique(copies.map(c => [c.work, c.url].join(' '))).size, copies.length);
const books = cid => unique(assignments.filter(a => a.course === cid).map(a => a.work));
const yale = books('y202');
const grinnell = books('g100');
assert.deepEqual([...yale].filter(id => grinnell.has(id)), ['ordinary']);
assert.equal(books('y119').size, 13);
assert.equal(books('u3401').size, 22);
assert.equal(yale.size, 6);
assert.equal(grinnell.size, 5);
const maynard = books('g2203');
const purcell = books('g2204');
assert.equal(maynard.size, 7);
assert.equal(purcell.size, 7);
assert.deepEqual([...maynard].filter(id => purcell.has(id)), ['arnold']);
assert.ok(maynard.has('yellow-wallpaper') && !purcell.has('yellow-wallpaper'));
assert.ok(purcell.has('equiano') && !maynard.has('equiano'));
assert.ok(contexts.some(c => c.id === 'g1401' && c.status === 'unknown'));
assert.equal(books('mit21l001').size, 10);
assert.ok(!books('mit21l001').has('metamorphoses'));
assert.ok(books('y119').has('foner') && !books('y119').has('foner-long'));
assert.equal(assignments.filter(a => a.work === 'foner-long').length, 0);
assert.ok(copies.some(c => c.work === 'foner' && c.kind === 'sample'));
assert.ok(!works.find(w => w.id === 'foner').text);
assert.ok(copies.some(c => c.work === 'foner' && c.kind === 'interview' && c.url.endsWith('.mp3')));
assert.ok(!copies.some(c => ['lecture','interview'].includes(c.kind) && c.label.startsWith('Audiobook')));
const assignedMarx = assignments.find(a => a.work === 'manifesto' && a.course === 'g100');
assert.ok(assignedMarx.scope.includes('parts I–II') && assignedMarx.scope.includes('part III'));
for (const r of recordings) {
  const selection = tracks.filter(t => t.recording === r.id);
  assert.ok(selection.length > Number(r.start));
  selection.forEach((t, index) => {
    https(t.url);
    assert.equal(Number(t.index), index);
    assert.ok(t.label && t.url.toLowerCase().endsWith('.mp3'));
  });
}
assert.equal(unique(tracks.map(t => t.url)).size, tracks.length);
for (const t of tracks) assert.ok(recordings.some(r => r.id === t.recording));
for (const mirror of mirrors) {
  const recording = recordings.find(r => r.id === mirror.recording);
  assert.ok(recording);
  https(mirror.url);
  assert.ok(!copies.some(c => c.work===recording.work && c.url===mirror.url));
}
const hashes = table('text/provenance.tsv');
for (const work of works.filter(w => w.text)) {
  const input = bytes('text/' + work.id + '.json');
  const book = JSON.parse(input);
  const provenance = hashes.find(row => row.work === work.id);
  assert.equal(createHash('sha256').update(input).digest('hex'), provenance.json_sha256);
  assert.equal(new Set(book.sections.map(s => s.id)).size, book.sections.length);
  assert.ok(book.sections.find(s => s.id === book.start)?.paragraphs[0]);
  assert.ok(book.sections.every(s => s.paragraphs.length && s.paragraphs.every(p => p.trim())));
}
console.log(assignments.length + ' course-to-work records, ' + unique(assignments.map(a => a.work)).size + ' distinct entries on ' + contexts.filter(c => c.status === 'reviewed').length + ' reviewed lists.');
console.log(copies.length + ' access or companion links, ' + recordings.length + ' in-page recordings, ' + tracks.length + ' tracks.');
console.log(hashes.length + ' reader text checksums match. Course choices, bounded differences, edition handling and access types passed.');

const degreePaths = table('data/degree-paths.tsv');
const degreeCourses = table('data/degree-path-courses.tsv');
const degreeReadings = table('data/degree-path-readings.tsv');
const degreeGaps = table('data/degree-path-gaps.tsv');
const degreeCopies = table('data/degree-path-copies.tsv');
const expectedDegrees = new Map([
  ['grinnell-history-2020-2023', [8, 32, 79]],
  ['fsu-history-2026-example', [13, 39, 47]],
  ['miami-history-2026-example', [12, 36, 47]],
  ['mvsu-history-2017-2019', [13, 39, 18]],
  ['mvsu-history-other', [4, 0, 4]],
  ['olemiss-history-example', [11, 33, 25]],
  ['reed-history-2010-2014', [9, 0, 105]],
  ['reed-history-other', [11, 0, 123]],
  ['chicago-history-sections', [15, 0, 193]],
  ['olemiss-history-other', [35, 0, 79]],
  ['grinnell-history-other', [11, 0, 96]],
  ['fsu-history-other', [38, 0, 138]],
  ['miami-history-other', [30, 0, 72]],
  ['mit-history-2025-example', [11, 132, 160]],
  ['mit-history-other', [5, 0, 55]],
  ['yale-history-global-2024-2026', [12, 12, 125]],
  ['yale-history-other', [14, 0, 149]],
  ['usf-history-2026-fuse', [12, 36, 65]],
  ['usf-history-other', [100, 0, 305]],
  ['uwmadison-history-samples', [12, 0, 51]],
  ['umich-history-samples', [1, 0, 11]],
  ['oberlin-history-samples', [4, 0, 58]],
  ['famu-history-samples', [33, 0, 57]],
  ['fau-history-samples', [20, 0, 87]],
  ['fgcu-history-samples', [18, 0, 25]],
  ['fiu-history-samples', [62, 0, 105]],
  ['ucf-history-samples', [43, 0, 63]],
  ['unf-history-samples', [14, 0, 28]],
  ['uwf-history-samples', [16, 0, 42]],
  ['ggc-history-samples', [116, 0, 201]],
  ['kennesaw-history-samples', [178, 0, 679]],
  ['uncfsu-history-samples', [6, 0, 6]],
  ['kent-history-samples', [26, 0, 112]],
  ['osu-history-samples', [33, 0, 183]],
  ['utoledo-history-samples', [19, 0, 43]],
  ['wright-history-samples', [13, 0, 32]],
  ['shsu-history-samples', [1, 0, 1]],
  ['tamu-history-samples', [61, 0, 350]],
  ['tamucc-history-samples', [41, 0, 229]],
  ['tsu-history-samples', [34, 0, 70]],
  ['uh-history-samples', [47, 0, 148]],
  ['uhcl-history-samples', [14, 0, 28]],
  ['uhd-history-samples', [43, 0, 125]],
  ['unt-history-samples', [3, 0, 6]],
  ['utexas-history-samples', [7, 0, 43]],
  ['auburn-history-samples', [1, 0, 1]],
  ['berry-history-samples', [1, 0, 5]],
  ['bowiestate-history-samples', [1, 0, 2]],
  ['charleston-history-samples', [1, 0, 4]],
  ['emory-history-samples', [1, 0, 11]],
  ['gatech-history-samples', [1, 0, 1]],
  ['jsums-history-samples', [1, 0, 1]],
  ['odu-history-samples', [1, 0, 3]],
  ['njit-history-samples', [2, 0, 10]],
  ['hunter-history-samples', [1, 0, 1]],
  ['rutgers-camden-history-samples', [1, 0, 3]],
  ['american-history-samples', [1, 0, 7]],
  ['clarku-history-samples', [1, 0, 13]],
  ['tamusa-history-samples', [1, 0, 3]],
  ['utep-history-samples', [1, 0, 1]],
  ['uttyler-history-samples', [1, 0, 1]],
  ['untdallas-history-samples', [1, 0, 2]],
  ['msutexas-history-samples', [1, 0, 1]],
  ['sulross-history-samples', [2, 0, 3]],
  ['purdue-history-samples', [3, 0, 6]],
  ['indianastate-history-samples', [2, 0, 2]],
  ['andrews-history-samples', [1, 0, 1]],
  ['umduluth-history-samples', [1, 0, 4]],
  ['uic-history-samples', [3, 0, 11]],
  ['macalester-history-samples', [2, 0, 4]],
  ['wmich-history-samples', [1, 0, 3]],
  ['uni-history-samples', [2, 0, 4]],
  ['hope-history-samples', [1, 0, 2]],
  ['colostate-history-samples', [3, 0, 8]],
  ['sacstate-history-samples', [1, 0, 2]],
  ['nau-history-samples', [1, 0, 1]],
  ['boulder-history-samples', [1, 0, 3]],
  ['hilo-history-samples', [1, 0, 8]],
  ['plnu-history-samples', [2, 0, 3]],
  ['mostate-history-samples', [1, 0, 2]],
  ['uwseattle-history-samples', [1, 0, 5]],
  ['mizzou-history-samples', [1, 0, 2]],
  ['mwsu-history-samples', [1, 0, 2]],
  ['ku-history-samples', [1, 0, 2]],
  ['montana-history-samples', [1, 0, 3]],
  ['sjsu-history-samples', [1, 0, 1]],
  ['eastbay-history-samples', [1, 0, 2]],
  ['harvard-history-samples', [1, 0, 16]],
  ['york-cuny-history-samples', [1, 0, 3]],
  ['umbc-history-samples', [1, 0, 17]],
  ['udel-history-samples', [2, 0, 9]],
  ['dickinson-history-samples', [2, 0, 2]],
  ['marshall-history-samples', [1, 0, 1]],
  ['apus-history-samples', [2, 0, 3]],
  ['ung-history-samples', [1, 0, 1]],
  ['wesleyanga-history-samples', [1, 0, 1]],
  ['ufl-history-samples', [3, 0, 6]],
  ['uncg-history-samples', [2, 0, 6]],
  ['moravian-history-samples', [3, 0, 6]],
  ['kingspa-history-samples', [1, 0, 4]],
  ['gmu-history-samples', [1, 0, 2]],
  ['longwood-history-samples', [1, 0, 3]],
  ['marybaldwin-history-samples', [1, 0, 5]],
  ['nsu-history-samples', [1, 0, 1]],
  ['pitt-history-samples', [2, 0, 21]],
  ['umdcp-history-samples', [1, 0, 31]],
  ['mtsu-history-samples', [2, 0, 6]],
  ['uky-history-samples', [2, 0, 19]],
  ['lindsey-history-samples', [1, 0, 1]],
  ['wku-history-samples', [1, 0, 4]],
  ['blc-history-samples', [1, 0, 3]],
  ['siue-history-samples', [2, 0, 3]],
  ['luc-history-samples', [2, 0, 5]],
  ['hanover-history-samples', [2, 0, 16]],
  ['kenyon-history-samples', [1, 0, 5]],
  ['uwm-history-samples', [1, 0, 2]],
  ['ysu-history-samples', [3, 0, 9]],
  ['bowdoin-history-samples', [1, 0, 7]],
  ['unh-history-samples', [1, 0, 1]],
  ['middlebury-history-samples', [1, 0, 6]],
  ['uri-history-samples', [1, 0, 6]],
  ['uconn-history-samples', [1, 0, 3]],
  ['trincoll-history-samples', [1, 0, 3]],
  ['holycross-history-samples', [1, 0, 6]],
  ['westfield-history-samples', [1, 0, 4]],
  ['umassamherst-history-samples', [2, 0, 15]],
  ['bu-history-samples', [3, 0, 16]],
  ['princeton-history-samples', [2, 0, 11]],
  ['wpunj-history-samples', [1, 0, 1]],
  ['rutgers-nb-history-samples', [1, 0, 5]],
  ['rutgers-newark-history-samples', [1, 0, 4]],
  ['baruch-history-samples', [1, 0, 2]],
  ['buffalostate-history-samples', [2, 0, 11]],
  ['cortland-history-samples', [3, 0, 6]],
  ['rochester-history-samples', [2, 0, 25]],
  ['yeshiva-history-samples', [1, 0, 3]],
  ['uaf-history-samples', [3, 0, 7]],
  ['boisestate-history-samples', [1, 0, 4]],
  ['uidaho-history-samples', [2, 0, 6]],
  ['unlv-history-samples', [1, 0, 5]],
  ['uoregon-history-samples', [1, 0, 7]],
  ['willamette-history-samples', [1, 0, 2]],
  ['lclark-history-samples', [1, 0, 5]],
  ['pdx-history-samples', [2, 0, 7]],
  ['usu-history-samples', [1, 0, 2]],
  ['utah-history-samples', [2, 0, 4]],
  ['suu-history-samples', [4, 0, 5]],
  ['chaminade-history-samples', [1, 0, 1]],
  ['caltech-history-samples', [1, 0, 6]],
  ['calstatela-history-samples', [1, 0, 1]],
  ['westmont-history-samples', [1, 0, 2]],
  ['sdsu-history-samples', [3, 0, 9]],
  ['ucsb-history-samples', [2, 0, 3]],
  ['coloradomesa-history-samples', [1, 0, 4]],
  ['uarizona-history-samples', [2, 0, 6]],
  ['uwyo-history-samples', [1, 0, 8]],
  ['usouthdakota-history-samples', [1, 0, 10]],
  ['northernstate-history-samples', [1, 0, 2]],
  ['und-history-samples', [2, 0, 8]],
  ['unl-history-samples', [3, 0, 13]],
  ['ounorman-history-samples', [1, 0, 1]],
  ['uiowa-history-samples', [4, 0, 8]],
  ['truman-history-samples', [2, 0, 12]],
  ['calvary-history-samples', [1, 0, 4]],
  ['smu-history-samples', [1, 0, 3]],
  ['sfasu-history-samples', [3, 0, 6]],
  ['txstate-history-samples', [1, 0, 1]],
  ['utdallas-history-samples', [1, 0, 3]],
  ['tamiu-history-samples', [1, 0, 1]],
  ['rice-history-samples', [1, 0, 21]],
  ['unm-history-samples', [2, 0, 16]],
  ['loyno-history-samples', [1, 0, 6]],
  ['uog-history-samples', [4, 0, 41]],
  ['uam-history-2023', [11, 33, 27]],
  ['utc-history-2016', [13, 39, 50]],
  ['utc-history-alternatives', [2, 0, 5]],
  ['uprm-history-samples', [2, 0, 2]],
  ['oxy-history-samples', [1, 0, 7]],
  ['pepperdine-history-samples', [2, 0, 5]],
  ['cudenver-history-samples', [1, 0, 3]],
  ['clayton-history-samples', [1, 0, 2]],
  ['eiu-history-samples', [1, 0, 1]],
  ['northwestern-history-samples', [1, 0, 11]],
  ['ballstate-history-samples', [3, 0, 16]],
  ['ccismo-history-samples', [1, 0, 3]],
  ['marist-history-samples', [1, 0, 3]],
  ['lafayette-history-samples', [1, 0, 3]],
  ['messiah-history-samples', [4, 0, 30]],
  ['temple-history-samples', [1, 0, 2]],
  ['westminsterpa-history-samples', [2, 0, 6]],
  ['tlu-history-samples', [1, 0, 2]],
  ['ttu-history-samples', [1, 0, 4]],
  ['wayland-history-samples', [3, 0, 3]],
  ['asucampus-history-samples', [1, 0, 4]],
  ['weber-history-samples', [1, 0, 3]],
  ['stanford-history-samples', [1, 0, 6]],
  ['wilmington-history-samples', [1, 0, 5]],
  ['kent-stark-history-samples', [15, 0, 65]],
  ['kent-geauga-history-samples', [10, 0, 55]],
  ['kent-tuscarawas-history-samples', [10, 0, 36]],
  ['kent-ashtabula-history-samples', [4, 0, 20]],
  ['kent-east-liverpool-history-samples', [2, 0, 8]],
  ['kent-salem-history-samples', [3, 0, 21]],
  ['kent-trumbull-history-samples', [2, 0, 10]],
  ['osu-lima-history-samples', [4, 0, 8]],
  ['osu-marion-history-samples', [2, 0, 8]],
  ['osu-mansfield-history-samples', [1, 0, 13]],
  ['osu-newark-history-samples', [1, 0, 15]],
]);
assert.deepEqual(new Set(degreePaths.map(path => path.id)), new Set(expectedDegrees.keys()));
assert.equal(degreePaths.length, expectedDegrees.size);
assert.equal(unique(degreeReadings.map(row => row.id)).size, degreeReadings.length);
assert.equal(unique(degreeCourses.map(row => row.path + '/' + row.course)).size, degreeCourses.length);
const hasDegreeCourse = (path, id) => degreeCourses.some(row => row.path === path && row.course === id);
for (const path of degreePaths) {
  const [courseCount, credits, readingCount] = expectedDegrees.get(path.id);
  const courses = degreeCourses.filter(row => row.path === path.id);
  const readings = degreeReadings.filter(row => row.path === path.id);
  assert.equal(courses.length, courseCount);
  assert.equal(Number(path.expected_courses), courseCount);
  assert.equal(readings.length, readingCount);
  assert.equal(courses.reduce((total, row) => total + Number(row.credits), 0), credits);
  assert.equal(Number(path.expected_credits), credits);
  assert.deepEqual(courses.map(row => Number(row.order)), courses.map((_, i) => i + 1));
  assert.ok(path.cohort && path.kind && path.scope);
  https(path.catalog);
}
for (const row of degreeCourses) {
  assert.ok(expectedDegrees.has(row.path));
  assert.ok(row.requirement_slot && row.placement && row.code && row.title && row.term);
  https(row.source);
}
for (const row of degreeReadings) {
  assert.ok(hasDegreeCourse(row.path, row.course));
  assert.ok(row.title && row.status && row.locator);
  if (row.work_id) assert.ok(workIds.has(row.work_id));
  https(row.source);
}
for (const row of degreeGaps) {
  assert.ok(expectedDegrees.has(row.path) && row.description);
  if (row.course) assert.ok(hasDegreeCourse(row.path, row.course));
}
for (const row of degreeCopies) {
  assert.ok(degreeReadings.some(reading => reading.id === row.reading));
  assert.ok(row.label && row.detail);
  https(row.url);
}
assert.equal(degreeReadings.filter(row => row.work_id === 'arnold').length, 2);
const stalinism = degreeReadings.filter(row => row.work_id === 'stalinism');
assert.equal(stalinism.length, 2);
assert.equal(unique(stalinism.map(row => row.course)).size, 2);
assert.ok(stalinism.some(row => row.portion.includes('228')));
assert.ok(stalinism.some(row => row.portion.includes('229')));
assert.equal(degreeCopies.find(row => row.reading === 'g212fa23-grinnell-l073')?.url,
  'https://www.americanyawp.com/text/05-the-american-revolution/');
console.log(degreeCourses.length + ' history degree courses, ' + degreeReadings.length + ' sourced reading records across ' + degreePaths.length + ' paths.');

await import('./history/check.mjs');
await import('./ou/check.mjs');
