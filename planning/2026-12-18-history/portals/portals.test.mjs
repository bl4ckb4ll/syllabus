import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFile} from 'node:fs/promises'
import {discover, listed} from './portals.mjs'

const target = {slug:'example', unitid:'123456', school:'Example', prefix:'HIST', term:'Fall 2026'}
const item = {title:'HIST 312 01', code:'a1', sub_title:'Regional history',
  family_name:'syllabus', entity_type:'section', visibility:'general_public', term_name:'Fall 2026'}

test('filter by course number, public visibility, term, section and subject', () => {
  for (const changes of [{}, {title:'HIST 30070 001',term_name:'Autumn 2026'},
    {term_name:'2026 Fall'}, {title:'HIST 320W 001'}]) assert.ok(listed({...item,...changes},target))
  for (const changes of [{visibility:'private'}, {family_name:'template'}, {entity_type:'program'},
    {title:'MATH 312 01'}, {title:'HIST 531 02'}, {term_name:'Spring 2026'}, {code:'../bad'}]) {
    assert.equal(listed({...item,...changes},target),false)
  }
  assert.ok(!listed({...item,term_name:'Fall 2026 - Galveston'},{...target,slug:'tamu'}))
})

const page = (items, n, total) => Buffer.from(JSON.stringify({sys:{success:true},items,
  pagination:{page:n,returned:items.length,page_size:500,total}}))

test('later pages, hash receipts and public-only output', async () => {
  const first = Array.from({length:500}, (_, n) => ({...item, code:'f'+n, visibility:'private'}))
  const calls = []
  const result = await discover(target, async url => {
    calls.push(url)
    return calls.length === 1 ? page(first,0,501) : page([item],1,501)
  })
  assert.equal(calls.length,2)
  assert.match(calls[1],/subject_name=HIST&page=1&page_size=500$/)
  assert.equal(result.pages.length,2)
  assert.match(result.pages[1][9],/^[a-f0-9]{64}$/)
  assert.equal(result.sections.length,1)
  assert.equal(result.sections[0].source,'https://example.simplesyllabus.com/api2/doc-html/a1')
})

test('short and overlapping pages are errors, empty listings are valid', async () => {
  await assert.rejects(discover(target, async () => page([],0,5)),/Short page/)
  await assert.rejects(discover(target, async () => page([item,item],0,2)),/Repeated ID/)
  const {pages, sections} = await discover(target,async () => page([],0,0))
  assert.equal(pages.length,1)
  assert.equal(sections.length,0)
})

async function rows(name) {
  const text = await readFile(new URL(name + '.tsv',import.meta.url),'utf8')
  const [header,...data] = text.trimEnd().split(/\r?\n/).map(line => line.split('\t'))
  return data.map(row => {
    assert.equal(row.length, header.length)
    return Object.fromEntries(header.map((cell,i) => [cell,row[i]]))
  })
}

test('receipts, sampled sections, schools and reading annotations join without gaps',async () => {
  const schools = await rows('schools'), courses = await rows('courses'), books = await rows('readings')
  const pages = await rows('portal-index'), sections = await rows('sections'), targets = await rows('targets')
  const byCourse = new Map(courses.map(c => [c.course,c]))
  assert.equal(byCourse.size,courses.length)
  assert.equal(new Set(sections.map(s => s.course)).size, sections.length)
  assert.equal(new Set(targets.map(t => t.unitid)).size,targets.length)
  for (const target of targets) {
    const receipts = pages.filter(p => p.slug === target.slug)
    assert.ok(receipts.length > 0)
    assert.equal(receipts.reduce((n,p) => n + Number(p.public_candidates),0),
      sections.filter(s => s.slug === target.slug).length)
    assert.equal(receipts.reduce((n,p) => n + Number(p.returned),0),Number(receipts[0].total))
    for (const p of receipts) {
      assert.equal(p.unitid,target.unitid)
      assert.match(p.sha256,/^[a-f0-9]{64}$/)
    }
  }
  assert.deepEqual(new Set(courses.map(c => c.slug)),new Set(schools.map(s => s.slug)))
  assert.deepEqual(new Set(sections.filter(s => s.status === 'sampled').map(s => s.course)),new Set(byCourse.keys()))
  for (const s of schools) assert.ok(targets.some(t => t.slug === s.slug && t.school === s.school && t.catalog === s.catalog))
  for (const c of courses) {
    assert.ok(books.some(b => b.course === c.course))
    assert.ok(sections.some(s => s.course === c.course && s.source === c.source && s.code === c.code))
    assert.match(c.sha256,/^[a-f0-9]{64}$/)
  }
  for (const book of books) {
    assert.equal(byCourse.get(book.course)?.source,book.source)
    assert.ok(book.locator && book.title)
    assert.ok(['scheduled','required','listed','planned','optional'].includes(book.status))
    assert.match(book.isbn,/^(\d{9}[\dX]|\d{13})?$/)
  }
})
