// Bundle the public OU index for offline reading. No reader profiles or private study data.
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

export const names = ['modules','readings','tasks','materials','examples','assessments','pathways','other-modules'];
const file = name => readFileSync(new URL('../../web/'+name,import.meta.url),'utf8');
export const source = name => file('data/ou-'+name+'.tsv');
export function build() {
  const data = Object.fromEntries(names.map(name => [name,source(name)]));
  const escaped = JSON.stringify(data).replaceAll('<','\\u003c');
  const script = file('ou.js');
  if (/<\/script/i.test(script)) throw Error('Unexpected script terminator');
  return file('ou.html')
    .replace('id="dataset" type="application/json">', match => match+escaped)
    .replace('<script src="ou.js"></script>', () => '<script>'+script+'</script>');
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if (process.argv.length!==3) throw Error('Provide a new output filename');
  writeFileSync(process.argv[2],build(),{flag:'wx'});
}
