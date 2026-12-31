// Public research copies, separate from the ICU acquisition pipeline.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const [list,dir,mode='offline']=process.argv.slice(2);
if(!list||!dir||!['offline','research'].includes(mode))throw Error('review.mjs sample.tsv CACHE [research|offline]');
mkdirSync(dir,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const input=readFileSync(list,'utf8').trimEnd().split('\n').slice(1);
const perHost=new Map(), results=new Map();
for(const line of input) {
  const [id,domain,score,link]=line.split('\t'),url=new URL(link);
  if(sha(link).slice(0,12)!==id||!domain.endsWith('.edu')||!(url.hostname===domain||url.hostname.endsWith('.'+domain))||url.username||url.password||url.protocol!=='https:'||url.port||url.search||!url.pathname.toLowerCase().endsWith('.pdf'))throw Error('Unapproved document URL '+link);
  const batch=perHost.get(domain)||[];batch.push({id,domain,link});perHost.set(domain,batch);
}
const queue=[...perHost.values()];
async function sample({id,domain,link}){
  const file=join(dir,id+'.pdf');
  let state='pending', digest='-',pages='-';
  try{
    if(!existsSync(file)&&mode==='research') {
      const response=await fetch(link,{signal:AbortSignal.timeout(20000),redirect:'manual'});
      if(!response.ok)throw Error('HTTP_'+response.status);
      const chunks=[];let size=0;
      for await(const c of response.body){size+=c.length;if(size>12*1024**2)throw Error('size_limit');chunks.push(c)}
      const pdf=Buffer.concat(chunks);
      if(pdf.subarray(0,5).toString()!=='%PDF-')throw Error('not_PDF');
      writeFileSync(file,pdf);
    }
    if(!existsSync(file))throw Error('no_local_copy');
    const pdf=readFileSync(file);digest=sha(pdf);
    const s=execFileSync('pdftotext',['-layout','-f','1','-l','60','-','-'],{encoding:'utf8',input:pdf,timeout:12000,maxBuffer:4000000,stdio:['pipe','pipe','pipe']});
    pages=s.split('\f').filter(Boolean).length;
    writeFileSync(join(dir,id+'.txt'),s);
    state=s.trim()?'text_extracted':'empty_text';
  }catch(e){state=/^(HTTP_\d+|size_limit|no_local_copy|not_PDF)$/.test(e.message)?e.message:digest==='-'?'fetch_failure':'parse_failure'}
  results.set(id,[id,domain,state,pages,digest,link].join('\t'));
}
async function worker(){while(queue.length){for(const doc of queue.shift()){await sample(doc);if(mode==='research')await delay(480)}}}
await Promise.all(Array.from({length:4},worker));
console.log('id\tdomain\tresult\tpages_checked\tsha256\turl');
for(const row of input)console.log(results.get(row.split('\t')[0]));
