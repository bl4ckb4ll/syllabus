"""Rebuild the US Philosophy bachelor's reporting frame from the pinned IPEDS files."""
import csv
import hashlib
import io
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlsplit
from zipfile import ZipFile

STATES = set("AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC".split())
YEARS = ['2024', '2025']


def read(path):
    lines = path.read_text(encoding='utf8').splitlines()
    header = lines[0].split('\t')
    return [dict(zip(header, line.split('\t'), strict=True)) for line in lines[1:]]


def write(path, rows):
    with path.open('w', encoding='utf8') as out:
        columns = list(rows[0])
        print(*columns, sep='\t', file=out)
        for row in rows:
            values = [str(row[k]) for k in columns]
            if any(c in v for v in values for c in '\r\n\t'):
                raise ValueError(row)
            print(*values, sep='\t', file=out)


def table(cache, entry):
    url = entry['url']
    path = cache / url.split('/')[-1]
    if not path.exists():
        subprocess.run(['curl', '-fsSL', '--retry', '2', '-o', str(path), url], check=True)
    if hashlib.sha256(path.read_bytes()).hexdigest() != entry['zip_sha256']:
        raise ValueError(f'Check archive version: {path}')
    with ZipFile(path) as archive:
        payload = archive.read(entry['member'])
    if hashlib.sha256(payload).hexdigest() != entry['member_sha256']:
        raise ValueError(entry['member'])
    return csv.DictReader(io.TextIOWrapper(io.BytesIO(payload), encoding='utf-8-sig', newline=''))


def count(rows, schools):
    awards = {}
    for r in rows:
        if r['CIPCODE'] != '38.0101' or r['AWLEVEL'] != '5':
            continue
        unit = r['UNITID']
        key = (unit, r['MAJORNUM'])
        if (unit not in schools or key in awards or key[1] not in ('1', '2')
                or r['XCTOTALT'] != 'R' or not r['CTOTALT'].isdigit()):
            raise ValueError(key)
        awards[key] = int(r['CTOTALT'])
    return awards


def build(cache):
    inputs = {(e['year'], e['role']): e for e in read(Path(__file__).with_name('ipeds-sources.tsv'))}
    units, totals = {}, {}
    for year in YEARS:
        schools = {r['UNITID']: r for r in table(cache, inputs[year, 'directory'])}
        units.update(schools)
        totals[year] = count(table(cache, inputs[year, 'completions']), schools)
    output = []
    for unit, school in sorted(units.items()):
        if school['STABBR'] not in STATES:
            continue
        address = school['WEBADDR'].strip()
        host = urlsplit(address if '://' in address else 'https://' + address).hostname or ''
        row = dict(unitid=unit, institution=school['INSTNM'], state=school['STABBR'],
                   domain=host.removeprefix('www.'))
        for year in YEARS:
            for num, typ in [('1', 'first'), ('2', 'second')]:
                row[typ + year] = totals[year].get((unit, num), '')
        counts = [row[f + y] for f in ('first', 'second') for y in YEARS]
        if counts == [''] * 4:
            continue
        row['status'] = 'first' if any(counts[:2]) else 'second_only' if any(counts[2:]) else 'zero'
        output.append(row)
    return output


if __name__ == '__main__':
    directory = Path(sys.argv[1])
    directory.mkdir(parents=True, exist_ok=True)
    write(Path(sys.argv[2]), build(directory))
