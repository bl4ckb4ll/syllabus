import test from 'node:test';
import assert from 'node:assert/strict';
import {rows,data} from '../../../reading-room/source/history/intake.mjs';
import {pending} from './acquire.mjs';
const read = name => rows('planning/2026-12-21-history/batch/'+name+'.tsv');
const keyed = list => {
  const result=new Map(list.map(row=>[row.course,row]));
  assert.equal(result.size,list.length);
  return result;
};
const assigned = read('readings');
const sourceBySection = keyed(read('receipts'));
const courses = keyed(read('courses'));
const decisions = keyed(read('decisions'));
const identity = keyed(read('identity/campuses'));
const scopes = keyed(read('scope'));

test('all public sections have a decision and only supported entries reach the shelf',()=>{
  const queue = pending();
  assert.equal(decisions.size,894);
  assert.equal(courses.size,821);
  assert.equal(assigned.length,2651);
  const bySection=Map.groupBy(assigned,row=>row.course);
  const shelf=keyed(rows(data+'degree-path-courses.tsv'));
  const programs=new Map(rows(data+'history-index.tsv').map(r=>[r.unitid,r.path]));
  const roles=keyed(read('matches'));
  for(const r of queue){
    const d=decisions.get(r.course);
    assert.equal(d.unitid,identity.get(r.course).unitid);
    assert.ok(d.basis);
    const books=bySection.get(r.course)??[];
    assert.equal(+d.readings,books.length);
    assert.equal(d.decision,books.length?'selected':'held');
    assert.equal(courses.has(r.course),!!books.length);
    assert.equal(shelf.has(r.course),!!books.length);
    if (!books.length) {
      assert.ok(!roles.has(r.course));
      continue;
    }
    const section=courses.get(r.course);
    for(const k of ['code','term','source','title']) assert.equal(section[k],r[k],r.course);
    assert.equal(section.sha256,sourceBySection.get(r.course).sha256);
    assert.equal(shelf.get(r.course).path,programs.get(d.unitid));
    if (scopes.has(r.course)) {
      assert.match(section.placement,/dual enrollment/);
      assert.ok(!roles.has(r.course));
    }
    for (const book of books) {
      assert.equal(book.source,r.source);
      assert.ok(book.locator && book.title && book.status);
      assert.doesNotMatch(Object.values(book).join(' '),/\S+@\S+\.\w+/);
    }
  }
  assert.equal(decisions.get('utexas-3sy2cnx36').decision,'held');
  assert.equal(decisions.get('utexas-3sy2cnx36').unitid,'-');
  assert.equal(new Set([...courses.values()].map(c=>c.slug)).size,33);
});

test('preserve section-specific page ranges, instructor overrides and conflicting labels',()=>{
  const selections=assigned.filter(r=>r.title==='The Labor of Politics');
  for(const [course,pages] of [['tamucc-mbgnd2oro','pp. 407–417'],['tamucc-wiqg74cn2','pp. 75–85']]){
    const item=selections.find(r=>r.course===course);
    assert.equal(item.portion,pages);
    assert.equal(item.status,'scheduled');
  }
  for(const id of ['ggc-1g1mzh80x','ggc-2bjzp6qmx','ggc-0m3o12shv'])
    assert.equal(assigned.find(r=>r.course===id&&r.isbn==='9781319343347').status,'recommended');
  assert.equal(assigned.find(r=>r.course==='tamucc-cvb5b27b8'&&r.isbn==='9780226430577').status,'listed');
  assert.equal(assigned.find(r=>r.course==='fgcu-bnhqot6gv').status,'required');
  assert.equal(assigned.filter(r=>r.status==='Choose one of two').length,6);
});
