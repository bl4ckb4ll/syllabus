// Import only the four reviewed, public tables from a local Blackball checkout.
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const revision = '4be7a58b1d8a4b25b455d8277e16b76ac42a1f3e';
export const files = ['courses','readings','assignments','questions'];
const data = name => new URL('../../web/data/essay-'+name+'.tsv',import.meta.url);
const path = 'education/teaching/liberal-arts/';
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [checkout,mode] = process.argv.slice(2);
  assert.ok(checkout && (!mode || mode === '--import'),'Supply a Blackball checkout and optionally --import');
  const tables = files.map(name=>[name,execFileSync('git',['-C',checkout,'show',revision+':'+path+name+'.tsv'])]);
  for (const [name,body] of tables) {
    if (mode === '--import') writeFileSync(data(name),body,{flag:'wx'});
    assert.ok(readFileSync(data(name)).equals(body),name+' differs from Blackball');
  }
  console.log('Verified four essay tables at '+revision);
}
