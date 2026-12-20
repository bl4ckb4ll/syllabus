// Bounded, unauthenticated research copies for human reading review.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';

export const hash = b => createHash('sha256').update(b).digest('hex');
// Specific instructor sites corroborated by university records in the trail.
const faculty = new Set(['historiapr.wordpress.com','wyomingalmanac.com','www.kurthackemer.com',
  'www.marmorstein.website','ouushistory.wordpress.com','typriest.com','mikezmolek.org','www.mikezmolek.org']);
export function allowed(link) {
  let u;
  try { u = new URL(link); } catch {return false}
  return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
    (faculty.has(u.hostname) || /[.](edu|edu[.]pr|simplesyllabus[.]com|instructure[.]com|libretexts[.]org)$/.test(u.hostname)) &&
    !/[\s<>"#]|(?:login|signin|logout|register|sessionid|token=|password|apikey|\/sso\/)/i.test(link);
}
export function textOf(bytes, format) {
  if (format==='pdf') return execFileSync('pdftotext',['-layout','-f','1','-l','60','-','-'],
    {input:bytes,timeout:15000,maxBuffer:5000000,encoding:'utf8',stdio:['pipe','pipe','pipe']});
  return bytes.toString('utf8').replace(/<(style|script|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,' ')
    .replace(/<\/(?:p|div|tr|h\d|li|header|article)>|<br\b[^>]*>/gi,'\n')
    .replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&')
    .replace(/&quot;/gi,'"').replace(/[ \t]+/g,' ').replace(/(?:\r?\n\s*)+/g,'\n');
}
export async function review(link, dir, mode='offline') {
  const id = hash(link).slice(0,12), base=join(dir,id);
  let status = 'no_local_copy', sha256 = '-', format = '-', redirect = '-';
  if (!allowed(link)) throw Error('Outside research scope '+link);
  mkdirSync(dir,{recursive:true});
  try {
    if(!existsSync(base+'.raw') && mode==='research') {
      const res=await fetch(link,{signal:AbortSignal.timeout(20000),redirect:'manual'});
      if(!res.ok) {
        const to=res.headers.get('location');
        if(res.status<400 && to) {
          const next=new URL(to,link).href;
          if(allowed(next)) redirect=next;
        }
        throw Error('HTTP_'+res.status);
      }
      let size=0;
      const chunks=[];
      for await(const c of res.body) {
        size+=c.length;
        if(size>12*1024**2) throw Error('size_limit');
        chunks.push(c);
      }
      const b=Buffer.concat(chunks);
      if(!b.length) throw Error('empty_body');
      writeFileSync(base+'.raw',b);
    }
    if(existsSync(base+'.raw')) {
      const bytes=readFileSync(base+'.raw');
      sha256=hash(bytes);
      const head=bytes.subarray(0,3072).toString();
      format=head.startsWith('%PDF-')?'pdf':/<(?:!doctype html|html|body|p|div|head|h1)\b/i.test(head)?'html':'other';
      if(format==='other') throw Error('unrecognized');
      const text=textOf(bytes,format);
      status=text.trim()?'extracted':'empty_text';
      writeFileSync(base+'.txt',text);
    }
  } catch(e) {
    status=/^(HTTP_\d+|size_limit|empty_body|unrecognized)$/.test(e.message)?e.message:sha256==='-'?'fetch_failure':'parse_failure';
  }
  return {id,status,format,sha256,redirect,url:link};
}
export async function reviewList(urls,dir,mode) {
  const hosts=new Map(), results=new Map();
  for(const url of urls){
    const name = new URL(url).hostname;
    if(!hosts.has(name))hosts.set(name,[]);
    hosts.get(name).push(url);
  }
  const queue=[...hosts.values()];
  async function worker() {
    while(queue.length){
      for(const url of queue.shift()) {
        results.set(url,await review(url,dir,mode));
        if(mode==='research')await delay(750);
      }
    }
  }
  await Promise.all(Array.from({length:4},worker));
  return urls.map(url=>results.get(url));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [list,dir,mode='offline']=process.argv.slice(2);
  if(!dir || !['offline','research'].includes(mode))throw Error('review.mjs URL_LIST CACHE [offline|research]');
  const urls=[...new Set(readFileSync(list,'utf8').trim().split(/\r?\n/).filter(Boolean))];
  const out=await reviewList(urls,dir,mode);
  console.log('id\tstatus\tformat\tsha256\tredirect\turl');
  for(const r of out)console.log(Object.values(r).join('\t'));
}
