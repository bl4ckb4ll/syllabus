"""Revisit reviewed citations. A network receipt cannot certify a reading or a major rule."""
import sys
from discover import here,rows,url,revisit,Path
def sources():
    return sorted({(r['unitid'],url.urldefrag(r['source_url'])[0]) for name in ('new','department','review') for r in rows(here/'data'/(name+'.tsv'))})
if __name__=='__main__':
    revisit(Path(sys.argv[1]),sources(),Path(sys.argv[2]))
