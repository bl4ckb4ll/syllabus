"""Extract EMU library subject-level assignments from a saved Course Materials page.

Input is HTML from https://guides.emich.edu/history/coursematerials.
Send stdout to a fresh file, then review differences against the previous TSV.
"""
import csv
import sys
from datetime import datetime
from pathlib import Path
from bs4 import BeautifulSoup

source = "https://guides.emich.edu/history/coursematerials"
columns = "unitid institution subject source_updated source_url source_section entry title contributors_as_listed publication_date_as_listed evidence".split()

def field(node, selector):
    found = node.select_one(selector)
    return " ".join(found.get_text(" ", strip=True).split()) if found else ""

def extract(html):
    doc = BeautifulSoup(html, "html.parser")
    intro = " ".join(doc.get_text(" ", strip=True).split())
    if "Eastern Michigan University" not in intro or "have been assigned in HIST classes" not in intro:
        raise ValueError("Check institution and department assignment statement")
    section = next(h for h in doc.select("h2,h3") if h.get_text(strip=True) == "HIST Ebooks")
    container = section.find_parent("div", class_="s-lib-box")
    books = container.select(".s-lg-book")
    if not books or len(books) != len(doc.select(".s-lg-book")):
        raise ValueError("Check for changed or additional book sections")
    date = datetime.strptime(doc.select_one('meta[name="DC.Date.Modified"]')["content"], "%b %d, %Y").date()
    for entry, node in enumerate(books, 1):
        title = field(node, ".s-lg-book-title")
        if not title:
            raise ValueError(f"No title at entry {entry}")
        authors = field(node, ".s-lg-book-author")
        publication = field(node, ".s-lg-book-prop-pubdate").removeprefix("Publication Date: ")
        yield [169798, "Eastern Michigan University", "HIST", date, source, "HIST Ebooks",
               entry, title, authors, publication, "assigned_in_subject_course_and_term_unknown"]

if __name__ == "__main__":
    rows = list(extract(Path(sys.argv[1]).read_bytes()))
    writer = csv.writer(sys.stdout, delimiter="\t", lineterminator="\n", quoting=csv.QUOTE_NONE, quotechar=None)
    writer.writerow(columns)
    writer.writerows(rows)
