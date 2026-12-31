"""Reconstruct section identities and candidate course roles. Run with the Syllabus checkout root."""
import argparse
import csv
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

def table(path):
    with path.open(encoding='utf8', newline='') as f:
        return list(csv.DictReader(f, delimiter='\t'))

def save(path, values):
    with path.open('w', encoding='utf8', newline='') as f:
        out = csv.DictWriter(f, fieldnames=list(values[0]), delimiter='\t', lineterminator='\n')
        out.writeheader()
        out.writerows(values)

# Page order may change. A refreshed search should be joined again on all three fields.
ohio_url = 'https://content.osu.edu/v2/classes/search?q=history&subject=history&term=1268&p='
ohio_units = {'Columbus':'204796', 'Lima':'204671', 'Mansfield':'204680',
              'Marion':'204699', 'Newark':'204705'}

def ohio_rows(cache, queue):
    by_code = {r['code']:r['course'] for r in queue if r['slug']=='osu'}
    assert len(by_code)==40
    output = []
    for i in range(1,5):
        f = cache / ('ohio%d.json' % i)
        body = f.read_bytes()
        page = json.loads(body)['data']
        assert page['totalPages']==4 and page['page']==i
        for match in page['courses']:
            item = match['course']
            if item['subject']!='HISTORY' or item['term']!='Autumn 2026':
                continue
            for section in match['sections']:
                code = 'HISTORY '+item['catalogNumber']+' '+section['classNumber']
                if code in by_code:
                    assert item['academicCareer']=='Undergraduate'
                    output.append(dict(course=by_code[code],code=code,campus=item['campus'],
                                       page=i,url=ohio_url+str(i),sha256=hashlib.sha256(body).hexdigest()))
    assert len(output)==len(by_code)==len({r['code'] for r in output})
    return output

def identity(r, ohio, kent):
    slug, unitid, code = r['slug'], r['target_unitid'], r['code']
    if slug=='osu':
        section = ohio[r['course']]
        assert section['code']==code and r['term']=='Autumn 2026'
        return ohio_units[section['campus']], 'Ohio State Autumn 2026 class search, '+section['campus']+'. See osu.tsv.'
    if slug=='kent':
        section = int(code.split()[-1])
        rows = [k for k in kent if int(k['first'])<=section<=int(k['last'])]
        assert len(rows)==1 and rows[0]['unitid']==r['kent_hint']
        return rows[0]['unitid'], 'Kent State registrar section range '+rows[0]['first']+'–'+rows[0]['last']+', '+rows[0]['campus']+'.'
    if slug=='wright':
        assert re.fullmatch(r'HST \d{4} \d{2}', code)
        return unitid, 'Wright State registration guide. Numeric section without Lake Campus W prefix.'
    if slug=='tamu':
        assert 'College Station' in r['term']
        return unitid, 'College Station stated in the term.'
    if slug=='utexas' and code=='HIS 392 41409':
        return '-', 'Excluded graduate seminar, course description at text line 23. University of Texas at Austin, 228778.'
    return unitid, 'Institutional portal in targets.tsv. No separate teaching location inferred.'

# Match only explicit published lists, bounded course groups, or section-specific conditions.
# The date on the program and the section term remain separate in the Reading Room.
def role(slug, n, unitid):
    if slug=='fau':
        if n in ('2010','2020'):
            return 'choice','Basic Courses, one of the two AMH surveys.'
        if n in ('4231','4611','4930'):
            return 'choice','Named in the United States History options.'
    if slug=='unf' and n in ('3111','3403'):
        return 'choice','Major Requirements, one 3000- or 4000-level AMH course for the US category.'
    if slug=='uwf':
        if n in ('2010','2020'):
            return 'choice','Major, four of five lower-division choices. These courses also appear as prerequisites.'
        if n in ('4111','4375','4642'):
            return 'choice','Major, two upper-level AMH courses in the additional requirements.'
    if slug=='ggc' and n in ('2111','2112'):
        return 'choice','2015–16 US concentration, p. 132. Conditional Area F sequence if omitted from Area E. The section is later.'
    if slug=='kennesaw':
        prefix='2024–25 BA, pp. 430–434. '
        if n in ('1111','1112','2111','2112'):
            return 'choice',prefix+'Core Field of Study, one US and one world survey. The section is later.'
        if n=='2206':
            return 'choice',prefix+'Core Field of Study elective list.'
        if n=='4499':
            return 'choice',prefix+'Senior thesis route with a research seminar.'
        for label,numbers in [('non-Western','3305 3381 3382 4374'),('US','3304 3311 3335 3341 4410'),
                              ('European','4445'),('History elective','3325 3328 4430 3398')]:
            if n in numbers.split():
                return 'choice',prefix+'Named in the '+label+' options.'
    if slug=='kent' and unitid in ('203517','203465'):
        for label,numbers in [('lower-division','11050 11051 12061 12071'),
                              ('area studies','30040 31040 31061 31085 31131 38495'),
                              ('thematic studies','31031 31035 31041 31075 31077 38595')]:
            if n in numbers.split():
                return 'choice','2026–27 BA, pp. 2–3. Named in the '+label+' options at Kent and Stark.'
        if n=='40092':
            return 'choice','2026–27 BA, p. 3, footnote 2. Up to three hours of the internship.'
    if slug=='tamu':
        if n in ('101','102','104'):
            return 'choice','First-year program requirements, HIST 101 or 103 and HIST 102 or 104.'
        if n in ('105','106'):
            return 'required','First-year program requirements, US history sequence. Grade C or better.'
        if n=='484':
            return 'choice','History elective note 3 allows at most three hours of HIST 484.'
    if slug=='tamucc':
        if n in ('1301','1302'):
            return 'general','BA overview and first-year sequence. Lower-division US history in the core, outside the major hours.'
        if n=='2321':
            return 'required','Lower-division survey in both the Historical Studies and Public History tracks.'
        if n in ('3340','3345','3382','4374'):
            return 'choice','Listed upper-division choice for both tracks.'
        if n=='4399':
            return 'other_track','Public History track internship. No parallel requirement in Historical Studies.'
    if slug=='tsu':
        if n in ('131','132'):
            return 'required','World History I and II under Major Requirements. Distinct from HIST 1301 and 1302.'
        if n=='381':
            return 'choice','Non-Western history elective under Major Requirements.'
        if n in ('1301','1302','2327','2328','2381','2382'):
            return 'general','First-year history selection outside the 30-hour Major Requirements list. No specific major slot established.'
    if slug=='uhcl':
        if n in ('1301','1302'):
            return 'general','2017–18 catalog, pp. 272–273. University Core. Major eligibility unverified.'
        if n in ('2321','3316'):
            return 'required','2017–18 catalog, p. 273. Listed under History Courses. The section is later.'

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('checkout', type=Path)
    parser.add_argument('--cache', type=Path, help='Reconstruct osu.tsv using ohio1.json through ohio4.json.')
    parser.add_argument('--output', type=Path, default=Path('.'))
    args = parser.parse_args()
    args.output.mkdir(parents=True,exist_ok=True)
    root = args.checkout
    wave = root/'planning/2026-12-21-history'
    earlier = table(root/'planning/2026-12-18-history/portals/sections.tsv')
    queue = []
    for decision in table(wave/'portals/reconciliation.tsv'):
        if decision['decision']!='unreviewed':
            continue
        source = earlier[int(decision['original_line'])-2]
        assert source['course']==decision['course']
        queue.append({**source,**decision})
    assert len(queue)==len({r['course'] for r in queue})==894
    kent = table(wave/'portals/kent-sections.tsv')
    if args.cache:
        rows = ohio_rows(args.cache,queue)
        save(args.output/'osu.tsv',rows)
    else:
        rows = table(Path(__file__).with_name('osu.tsv'))
    ohio = {r['course']:r for r in rows}
    assert len(ohio)==len(rows)==40
    known = {r['unitid'] for r in table(root/'reading-room/web/data/history-coverage.tsv')}
    rules = {r['unitid'] for r in table(wave/'requirements/majors.tsv') if r['scope']=='rule'}
    identities, links = [], []
    for r in queue:
        unitid, reason = identity(r,ohio,kent)
        assert unitid in known or unitid=='-'
        identities.append(dict(course=r['course'],unitid=unitid,basis=reason))
        choice = role(r['slug'], r['code'].split()[1],unitid)
        if choice:
            assert unitid in rules
            links.append(dict(unitid=unitid, course=r['course'],code=r['code'],role=choice[0],source='catalog',basis=choice[1]))
    save(args.output/'campuses.tsv', identities)
    save(args.output/'matches.tsv', links)
    print(len(identities),len(links),Counter(m['role'] for m in links))

if __name__=='__main__':
    main()
