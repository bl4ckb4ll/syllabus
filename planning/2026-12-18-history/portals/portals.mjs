// Public, anonymous History discovery. The reviewed book data stay human-edited.
import {createHash} from 'node:crypto'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {join, resolve} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {parseArgs} from 'node:util'

const digest = body => createHash('sha256').update(body).digest('hex')
const compact = value => String(value ?? '').replace(/\s+/g, ' ').trim()
const pageSize = 500

async function table(name) {
  const raw = await readFile(new URL(name + '.tsv', import.meta.url), 'utf8')
  const [header, ...lines] = raw.trimEnd().split(/\r?\n/).map(line => line.split('\t'))
  return lines.map(row => {
    if (row.length !== header.length) throw Error('Invalid row in ' + name)
    return Object.fromEntries(header.map((key, i) => [key, row[i]]))
  })
}

async function save(dir, name, rows) {
  const text = rows.map(row => row.map(compact).join('\t')).join('\n') + '\n'
  await writeFile(join(dir, name + '.tsv'), text)
}

export function listed(item, target) {
  if (item.visibility !== 'general_public' || item.family_name !== 'syllabus' ||
      item.entity_type !== 'section' || !/^[a-z0-9]+$/.test(item.code)) return false
  const [season, year] = target.term.split(' ')
  const term = item.term_name ?? ''
  if (!term.includes(year) || !(season === 'Spring' ? /spring/i : /fall|autumn/i).test(term)) return false
  if (target.slug === 'tamu' && !term.includes('College Station')) return false
  const match = /^([A-Z]+)\s+[1-4]\d{2,4}[A-Za-z]*\b/.exec(item.title)
  return match?.[1] === target.prefix
}

// Read to the reported end even when the term of interest is on a later page.
export async function discover(target, get) {
  const {slug, unitid, school, prefix, term} = target
  if (!/^[a-z0-9-]+$/.test(slug) || !/^[A-Z]+$/.test(prefix) ||
      !/^(Fall|Spring) 20\d\d$/.test(term)) throw Error('Invalid target')
  const base = 'https://' + slug + '.simplesyllabus.com/api2/'
  const pages = [], sections = [], seen = new Set()
  let total
  for (let page = 0; ; page++) {
    if (page >= 20) throw Error('Review page limit for ' + slug)
    const url = base + 'doc-library-search?subject_name=' + prefix + '&page=' + page + '&page_size=' + pageSize
    const file = slug + '-' + prefix + (page ? '-' + page : '') + '.json'
    const body = await get(url, file)
    const {sys, pagination, items} = JSON.parse(body)
    if (!sys?.success || !Array.isArray(items) || pagination?.page !== page ||
        pagination.page_size !== pageSize || items.length !== pagination.returned ||
        !Number.isInteger(pagination.total) || pagination.total < 0 ||
        (total !== undefined && total !== pagination.total)) {
      throw Error('Inconsistent public index for ' + url)
    }
    total = pagination.total
    if (items.length !== Math.min(pageSize, total - pageSize * page)) throw Error('Short page at ' + url)
    const before = sections.length
    for (const item of items) {
      if (seen.has(item.code)) throw Error('Repeated ID on ' + url)
      seen.add(item.code)
      if (listed(item, target)) {
        sections.push({slug, course: slug + '-' + item.code, code: compact(item.title),
          title: compact(item.sub_title), term: compact(item.term_name),
          id: item.code, source: base + 'doc-html/' + item.code})
      }
    }
    pages.push([slug, unitid, school, prefix, term, page, items.length, total,
      sections.length - before, digest(body), url])
    if (seen.size === total) break
  }
  return {pages, sections}
}

async function main() {
  const {values: options} = parseArgs({options: {
    offline: {type:'string'}, save: {type:'string'}, output: {type:'string'},
    parser: {type:'string'}, school: {type:'string'}, index: {type:'boolean'}
  }})
  if (!options.output || !!options.offline === !!options.save) {
    throw Error('Pass --output DIR and one of --offline CACHE or --save CACHE. Optional --index or --school SLUG.')
  }
  const cache = resolve(options.offline || options.save)
  const output = resolve(options.output)
  if (output === resolve(fileURLToPath(new URL('.', import.meta.url)))) {
    throw Error('Use a separate output directory to preserve reviewed receipts.')
  }
  const targets = (await table('targets')).filter(t => !options.school || t.slug === options.school)
  if (!targets.length) throw Error('Unknown school')
  const selected = (await table('courses')).filter(c => !options.school || c.slug === options.school)
  const reviewed = new Map(selected.map(c => [c.course, c]))
  const readings = await table('readings')
  const pages = [['slug','unitid','school','prefix','requested_term','page','returned','total','public_candidates','sha256','source']]
  const sections = [['slug','course','code','title','term','status','source']]
  const checks = [['course','result','matched_locators','readings','expected_sha256','actual_sha256','source']]
  const current = new Map()
  await mkdir(output, {recursive:true})
  if (options.save) await mkdir(cache, {recursive:true, mode:0o700})
  let lastRequest = 0
  const get = async (url, filename) => {
    const file = join(cache, filename)
    if (options.offline) return readFile(file)
    await delay(Math.max(0, 1000 - (Date.now() - lastRequest)))
    lastRequest = Date.now()
    const response = await fetch(url, {redirect:'error', signal:AbortSignal.timeout(30000)})
    if (!response.ok) throw Error(response.status + ' at ' + url)
    const body = Buffer.from(await response.arrayBuffer())
    await writeFile(file, body, {flag:'wx', mode:0o600})
    return body
  }
  for (const target of targets) {
    const found = await discover(target, get)
    pages.push(...found.pages)
    for (const entry of found.sections) {
      const {slug, course, code, title, term, source} = entry
      current.set(course, entry)
      sections.push([slug, course, code, title, term, reviewed.has(course) ? 'sampled' : 'index only', source])
    }
  }
  await save(output, 'portal-index', pages)
  await save(output, 'sections', sections)
  if (options.index) return
  const {candidates} = await import(options.parser ? pathToFileURL(resolve(options.parser))
    : new URL('../../../reading-room/source/history/discover-history-syllabi.mjs', import.meta.url))
  for (const [course, old] of reviewed) {
    const entry = current.get(course)
    const books = readings.filter(r => r.course === course)
    let found = 0, actual = '', state = 'absent'
    // Never fetch a removed or non-public document, even if its old URL is known.
    if (entry && entry.source === old.source) {
      const body = await get(entry.source, entry.id + '.html')
      actual = digest(body)
      const locators = new Set(candidates(body.toString('utf8')).map(c => c.heading + ', ' + c.locator))
      found = books.filter(r => r.source === old.source && locators.has(r.locator)).length
      state = actual !== old.sha256 ? 'changed' :
        ['title','code','term'].some(key => compact(old[key]) !== entry[key]) ? 'metadata changed' :
        found !== books.length || !books.length ? 'locator missing' : 'matched'
    }
    checks.push([course, state, found, books.length, old.sha256, actual, old.source])
    if (state !== 'matched') process.exitCode = 1
  }
  await save(output, 'review-check', checks)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
