"""Generate possible History URLs from Blackball's philosophy catalog. No URL is evidence by itself."""
from pathlib import Path
import csv, re, sys, hashlib, subprocess, concurrent.futures as futures, urllib.parse as url
from bs4 import BeautifulSoup
from collections import defaultdict

here=Path(__file__).resolve().parent
def rows(p):
    with open(p,encoding='utf8') as f: return list(csv.DictReader(f,delimiter='\t',quoting=csv.QUOTE_NONE))
def write(p,cols,records):
    with open(p,'w', encoding='utf8') as f:
        print(*cols.split(),sep='\t',file=f)
        for r in records:
            assert len(r)==len(cols.split()) and not any(set(str(v)) & set('\t\n\r') for v in r)
            print(*r,sep='\t',file=f)
def discover(f,coverage):
    targets={r['unitid'] for r in rows(coverage) if r['report']!='no_row' and r['state'] not in ['PR','GU','TX','CA','MI']}
    if Path(f).is_dir():
        catalog=Path(f)/'reading-room/web/data'
        identity={r['school']:r['unitid'] for r in rows(catalog/'philosophy-index.tsv') if r['support'] in ('direct','indexed')}
        previous=[dict(unitid=identity[r['school']],source_url=r['source_url']) for kind in ('majors','programs')
                  for r in rows(catalog/f'philosophy-{kind}.tsv') if r['school'] in identity and r.get('rule','prescribed') in ('prescribed','distribution','choose-one','elective')]
    else:previous=rows(f)
    for row in previous:
        for uid in row['unitid'].split('|'):
            if uid not in targets:continue
            for u in dict.fromkeys(re.findall(r'https?://[^\s|#]+',row['source_url'])):
                if not re.search('philosophy',u,re.I):continue
                u=re.sub(r'Philosophy','History',u)
                u=re.sub(r'philosophy','history',u,flags=re.I)
                u=re.sub(r'(?i)\bphil\b','hist',u)
                u=re.sub(r'(?i)\bphi\b','his',u)
                if '.edu' in url.urlsplit(u).netloc or 'smartcatalogiq.com' in url.urlsplit(u).netloc:
                    yield uid,u
def fetch(cache, job):
    uid,u=job
    key=hashlib.sha256(u.encode()).hexdigest()
    body=cache/key
    result=cache/(key+'.result')
    txt=cache/(key+'.txt')
    if not result.exists() or "\t" not in result.read_text() or result.read_text().startswith("error-23"):
        p=subprocess.run(['curl','-sSL','--proto','=https,http','--max-time','28','--max-filesize','12000000','-o',str(body),'-w','%{http_code}\t%{url_effective}',u],capture_output=True)
        result.write_text(p.stdout.decode() if not p.returncode else f'error-{p.returncode}\t{u}')
    code,final=result.read_text().split('\t')
    if code!='200' or not body.exists():return uid,u,final,code,'',''
    data=body.read_bytes()
    digest=hashlib.sha256(data).hexdigest()
    if data.startswith(b'%PDF'):
        text=subprocess.run(['pdftotext','-layout','-f','1','-l','80',str(body),'-'],capture_output=True).stdout.decode('utf8','replace')
    else:
        doc=BeautifulSoup(data,'html.parser')
        for tag in doc.select('nav,header,footer,aside,script,style,button,noscript,#sidebar,.breadcrumb'):tag.decompose()
        section=doc.select_one('main,article,#content-container,#main-content,#content') or doc
        for tag in section.select('td,th,span,a,strong,b,em,i,sup'):tag.unwrap()
        text=section.get_text('\n')
        if len(text.strip())<450:text=doc.get_text('\n')
    text='\n'.join(' '.join(s.split()) for s in text.splitlines() if s.strip())
    txt.write_text(text)
    return uid,u,final,code,digest,len(text)
def revisit(cache,jobs,receipt):
    cache.mkdir(exist_ok=True,parents=True)
    groups=defaultdict(list)
    for job in jobs:groups[url.urlsplit(job[1]).netloc].append(job)
    with futures.ThreadPoolExecutor(10) as pool:
        parts=list(pool.map(lambda group:[fetch(cache,j) for j in group],groups.values()))
    write(receipt,'unitid requested final status sha256 characters',sorted(r for part in parts for r in part))
if __name__=='__main__':
    jobs=sorted(set(discover(sys.argv[1],sys.argv[2])))
    print(len(jobs), flush=True)
    revisit(Path(sys.argv[3]),jobs,Path(sys.argv[4]))
