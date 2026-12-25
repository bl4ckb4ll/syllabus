import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';

const web = new URL('../../web/',import.meta.url);
const read = file=>readFileSync(new URL(file,web),'utf8');
const course = 'b80b70e48efd9be15bb8';
const reading = 'ph-9aad9af2ce7f8b950811';
const route = '#philosophy/hegel-right/';

test('the bilingual selection belongs to the scheduled reading, including its distinct remark',()=>{
  const source = read('data/philosophy-passages.tsv');
  assert.equal(createHash('sha256').update(source).digest('hex'),
    'bb62e6ea8ccaede1baf16631473906773232a6b5b217be234851bfb7607cd6e2');
  const rows = source.trimEnd().split('\n').slice(1).map(line=>line.split('\t'));
  assert.deepEqual(rows.map(row=>row[1]),['251','252','253','253r','254']);
  for (const [id,section,question,de,en,note,url] of rows) {
    assert.equal(id,reading);
    assert.ok(question && de && en && note && url.endsWith('/'+section.slice(0,3)+'-par-'+section.slice(0,3)+'.txt'));
  }
  const matches = read('data/philosophy-readings.tsv').split('\n').filter(line=>line.startsWith(reading+'\t'));
  assert.deepEqual(matches,[[
    reading,course,'Hegel','Philosophy of Right','','','scheduled','preface, introduction, §§1–274',
    'Week 7','PDF p. 5, layout line 6',course
  ].join('\t')]);
});

// Run the shipped router and renderers with a minimal document, including
// the single-file edition's own embedded tables and fetch implementation.
async function openRoom(hash,offlineScript) {
  const main = {focus(){}}, input = {setCustomValidity(message){this.error=message;},reportValidity(){}};
  const form = {querySelector:()=>input};
  const events = {}, location = {hash};
  const document = {
    querySelector:selector=>selector==='#content'?main:selector==='#passage-prefix'?form:{addEventListener(){}},
    querySelectorAll:()=>[],addEventListener(){}
  };
  const errors = [];
  const scripts = offlineScript || [...read('index.html').matchAll(/<script defer src="([^"]+)"/g)]
    .map(match=>read(match[1])).join('\n');
  runInNewContext(scripts,{
    document, location, URL, console:{error:error=>errors.push(error)},
    window:{addEventListener(type,callback){events[type]=callback;},scrollTo(){}},
    fetch:async path=>{
      if (path==='/study/session') throw Error('Static copy');
      assert.match(path,/^data\/[\w-]+\.tsv$/);
      return {ok:true,text:async()=>read(path)};
    }
  });
  async function rendered() {
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(errors,[]);
    return main.innerHTML;
  }
  const initial = await rendered();
  return {initial,async go(value){location.hash=value;events.hashchange();return rendered();},
    prefix(value){input.value=value;input.oninput();form.onsubmit({preventDefault(){}});return [location.hash,input.error];}};
}

test('join by reading ID, then retain passage, language and scope across views',async()=>{
  const {initial,go,prefix} = await openRoom('#philosophy/'+course);
  const entry = initial.split('id="'+reading+'"')[1].split('</article>')[0];
  assert.ok(entry.includes(route+'251/read'));
  assert.equal(initial.split(route).length,2);
  const first = await go(route+'252/first');
  assert.match(first,/lang="en">Under the supervision[^<]*own sphere\.<\/p>/);
  assert.match(first,/lang="de">Die Korporation[^<]*zweite Familie[^<]*bleibt\.<\/p>/);
  assert.match(first,/Compare with full text[\s\S]*second family/);
  assert.match(first,/2017\.pdf#page=5/);
  const words = await go(route+'254/words-g');
  assert.match(words,/lang="en">gives<\/p>/);
  assert.match(words,/lang="de">Geschicklichkeit Gefahr Gefahr gesichert gemeinsamen<\/p>/);
  assert.ok(words.includes(route+'253r/words-g'));
  assert.deepEqual(prefix('GeF'),[route.slice(1)+'254/words-GeF','']);
  assert.match(prefix('<script>')[1],/Enter a word/);
  assert.deepEqual(prefix('a\u0308'),[route.slice(1)+'254/words-%C3%A4','']);
  assert.match(await go(route+'253/words-%C3%A4'),/lang="de">äußere<\/p>/);
  const remark = await go(route+'253r/last');
  assert.match(remark,/Excerpt from the end of the remark/);
  assert.match(remark,/lang="en">Integrity receives its true recognition and honour\.<\/p>/);
  for (const invalid of ['253/bad','253/words-','253/words-%ZZ','253/words-%3Cscript%3E','999/read'])
    assert.match(await go(route+invalid),/Reading unavailable/,invalid);
});

test('reopen a saved prefix in the actual offline build',async t=>{
  const directory = mkdtempSync(join(tmpdir(),'hegel-'));
  t.after(()=>rmSync(directory,{recursive:true,force:true}));
  const output = join(directory,'philosophy.html');
  const build = fileURLToPath(new URL('../history/standalone.mjs',import.meta.url));
  execFileSync(process.execPath,[build,output,'--philosophy']);
  const script = readFileSync(output,'utf8').match(/<script>([\s\S]+?)<\/script>/)[1];
  const {initial,go} = await openRoom(route+'254/words-GeF',script);
  assert.match(initial,/No matching words/);
  assert.match(initial,/lang="de">Gefahr Gefahr<\/p>/);
  assert.ok((await go('#philosophy')).includes(route+'253/read'));
  assert.match(await go(route+'253/read'),/What does a member still have to prove/);
});
