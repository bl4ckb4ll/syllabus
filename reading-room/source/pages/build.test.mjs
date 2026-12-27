import './course-index.test.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appendFileSync,copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build,writeSite} from './build.mjs';

test('only the reviewed catalog is deployable', async t=>{
  const root = mkdtempSync(join(tmpdir(),'reading-room-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const output = join(root,'output');
  mkdirSync(output);
  writeFileSync(join(output,'private.txt'),'private canary');
  assert.throws(()=>writeSite(output),{code:'EEXIST'});
  const source = 'source/pages/';
  const reviewed = readFileSync(new URL('./reviewed.sha256',import.meta.url),'utf8').trimEnd()
    .split('\n').map(line=>'web/'+line.split('  ')[1]);
  for (const name of [...reviewed,'web/style.css','web/try-class.css','web/try-class.js','web/course-index.js','web/seminars.js','web/book-access.js','web/degree-paths.js',
      ...['index.html','catalog.js','catalog.css','build.mjs','reviewed.sha256'].map(name=>source+name)]) {
    mkdirSync(dirname(join(root,name)),{recursive:true});
    copyFileSync(new URL('../../'+name,import.meta.url),join(root,name));
  }
  for (const name of ['study/profiles/reader/notes','web/text/missing-rights.json','web/data/private.tsv',
      'web/assets/scan.pdf','web/.env','web/study.js']) {
    mkdirSync(dirname(join(root,name)),{recursive:true});
    writeFileSync(join(root,name),'private canary');
  }
  const staging = await import(pathToFileURL(join(root,source+'build.mjs')));
  assert.ok(staging.build()===build(),'An unrelated file changed the artifact');
  const path = join(root,'web/data/degree-paths.tsv');
  appendFileSync(path,'private canary');
  assert.throws(()=>staging.build(),/Unreviewed public input/);
  rmSync(path);
  symlinkSync(join(output,'private.txt'),path);
  assert.throws(()=>staging.build(),/Expected a regular input/);
});
