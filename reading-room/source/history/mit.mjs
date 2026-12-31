// Join MIT's term evidence and OCW meeting records by course and book.
import assert from 'node:assert/strict';
import {intake} from './intake.mjs';

export function addMIT(paths, allCourses, allReadings, allGaps, copies) {
  function append(path, courses, readings, gaps) {
    const codes = new Set(courses.map(c => c.course));
    assert.equal(codes.size, path.expected_courses);
    assert.equal(courses.reduce((s, c) => s + Number(c.credits), 0), path.expected_credits);
    assert.equal(new Set(readings.map(r => r.id)).size, readings.length);
    for (const r of readings) {
      assert(codes.has(r.course) && r.title && r.status && r.locator && r.source.startsWith('https://') && r.provenance);
    }
    for (const r of gaps) assert(!r.course || codes.has(r.course));
    paths.push(path);
    allCourses.push(...courses);
    allReadings.push(...readings);
    allGaps.push(...gaps);
  }

  const path = {
    "id": "mit-history-2025-example",
    "school": "Massachusetts Institute of Technology",
    "title": "History SB — Rome, East Asia and Africa",
    "cohort": "2025–26 degree chart with 2017–24 teaching examples",
    "kind": "historical_offerings_conditional",
    "expected_courses": 11,
    "expected_credits": 132,
    "catalog": "https://catalog.mit.edu/archive/2025-2026/degree-charts/history-course-21h/",
    "scope": "Seven electives chosen with an advisor must cover at least two regions, a period before 1700 and a modern period. This example pairs them with a separate seminar, methods, a tutorial and a thesis. Nine OpenCourseWare schedules document 108 of the 132 MIT units. Two courses were unavailable in 2025–26. The tutorial and thesis readings depend on the student’s project."
  };
  const slots = {
    "21H.132": ["Elective 1 · Mediterranean","Ancient Rome covers the pre-1700 requirement."],
    "21H.151": ["Elective 2 · East Asia","China through 1800. MIT lists this subject as unavailable in 2025–26."],
    "21H.152": ["Elective 3 · East Asia","Modern China covers the modern period."],
    "21H.154": ["Elective 4 · East Asia","Premodern Japan and the later image of the samurai. The 2025–26 catalog lists a spring term."],
    "21H.155": ["Elective 5 · East Asia","The 2025–26 catalog lists Modern Japan: 1600 to Present in the fall. The 2017 class begins in 1868."],
    "21H.165": ["Elective 6 · Africa","The 2025–26 catalog lists A Survey of Modern African History in the fall."],
    "21H.266": ["Elective 7 · Africa","The 2025–26 catalog lists this course as South Africa and Apartheid."],
    "21H.336": ["Seminar choice · Mediterranean","The major requires a 21H.3xx seminar in addition to 21H.390. MIT lists this seminar as unavailable in 2025–26."],
    "21H.390": ["Required methods · communication-intensive","Students need two prior History subjects or instructor permission. The 2025–26 catalog lists C. Horan. These readings come from Kenda Mutongi’s earlier class."],
    "21H.THT": ["Required pre-thesis tutorial","The tutorial precedes 21H.THU. The degree chart allocates 12 units. The subject description leaves units to individual arrangement."],
    "21H.THU": ["Required thesis · communication-intensive","Requires 21H.THT. The degree chart allocates 12 units. The subject description leaves units to individual arrangement."]
  };
  const gaps = [
    [
      "",
      "The courses illustrate one possible set of choices. A student would need advisor approval and a workable schedule. Books and source volumes can appear for a single chapter or selection. Articles, films and individual documents may also be assigned."
    ],
    [
      "mit-151",
      "The class ran in English with a parallel Chinese-language option. Individual students’ language choices and the extent of some selections remain unknown."
    ],
    [
      "mit-152",
      "Students also chose a film, novel or nonfiction book for a report. Their choices remain unknown. MIT prints an incomplete ISBN for China: A Religious State."
    ],
    [
      "mit-390",
      "The Fall 2025 reading schedule for Caley Horan’s offering remains unverified."
    ],
    [
      "mit-tht",
      "The student and advisor choose a research topic. No common reading list was found for the tutorial."
    ],
    [
      "mit-thu",
      "Each student assembles a bibliography for an individual thesis. Citations in completed theses document those projects only."
    ]
  ].map(([course, description]) => ({ path: path.id, course, description }));
  const courseId = code => 'mit-' + code.slice(4).toLowerCase();
  const courses = intake('mit/course-path').map((c, i) => ({
    path: path.id, order: i + 1, course: courseId(c.course),
    requirement_slot: slots[c.course][0], credits: c.units_in_major, placement: slots[c.course][1],
    code: c.course, title: c.offering_title || c['2025_26_catalog_title'],
    term: c.observed_term === 'unobserved' ? c['2025_26_catalog_term'] + ' · catalog only' : c.observed_term,
    instructor: c.instructor, source: c.syllabus_url || c.catalog_url
  }));

  // These dates, translators, edition numbers and hosts were checked against each row's OCW reading URL.
  // Years reproduce the course citations. They do not assert a match to an online copy or a unique edition.
  const editions = {
    "132-1": "2nd ed., 2011",
    "132-2": "trans. T.J. Luce, 2009",
    "132-3": "3rd ed., 1990",
    "132-4": "3rd ed., 1990",
    "132-5": "trans. Robin Waterfield, 2009",
    "132-6": "trans. Ian Scott-Kilvert, 1980",
    "132-7": "trans. Catharine Edwards, 2009",
    "132-8": "trans. A.J. Woodman, 2004",
    "132-26": "trans. Aubrey De Selincourt, 1965",
    "132-27": "trans. Ian Scott-Kilvert, Jeffrey Tatum and Christopher Pelling, 2013",
    "132-28": "trans. J.C. Yardley, 2009",
    "132-44": "trans. Bernadotte Perrin, Loeb Classical Library, 1918",
    "132-48": "trans. B.W.J.G. Wilson, 2003",
    "132-71": "2nd ed., 1998",
    "132-76": "2009",
    "132-77": "1994",
    "132-88": "2013",
    "132-106": "trans. S. Bagster, revised by Ernest Cushing Richardson, Fordham University",
    "132-108": "Livius",
    "151-1": "2nd ed., 1999",
    "151-2": "1996",
    "151-3": "2nd ed., 1993",
    "151-4": "2013",
    "151-5": "2005",
    "151-6": "2018",
    "151-20": "Chinese Philosophy Text Digitalization Project",
    "151-27": "Chinese Philosophy Text Digitalization Project",
    "151-28": "2020",
    "151-30": "Chinese Philosophy Text Digitalization Project",
    "151-37": "Chinese Philosophy Text Digitalization Project",
    "151-39": "Chinese Philosophy Text Digitalization Project",
    "151-41": "Chinese Philosophy Text Digitalization Project",
    "151-46": "Daodejing.org",
    "151-47": "Chinese Philosophy Text Digitalization Project",
    "151-49": "Chinese Philosophy Text Digitalization Project",
    "151-51": "Chinese Philosophy Text Digitalization Project",
    "151-63": "Chinese Philosophy Text Digitalization Project",
    "151-69": "2016",
    "151-71": "Chinese Notes",
    "151-73": "Chinese Philosophy Text Digitalization Project",
    "151-82": "1993",
    "151-85": "2019",
    "151-86": "Chinese Philosophy Text Digitalization Project",
    "151-87": "2017",
    "151-88": "Chinese Philosophy Text Digitalization Project",
    "151-90": "2015",
    "151-94": "Chinese Text Initiative, University of Virginia",
    "151-106": "2023",
    "151-128": "1997",
    "151-143": "1976",
    "151-144": "2013",
    "151-148": "2017",
    "151-149": "2005",
    "151-153": "trans. Sharon Kinoshita, 2016",
    "151-154": "2009",
    "151-200": "2023",
    "151-203": "trans. David Hawkes, 1974",
    "151-204": "trans. David Hawkes, 1977",
    "151-205": "trans. David Hawkes, 1981",
    "151-206": "trans. John Minford, 1982",
    "151-207": "trans. John Minford, 1986",
    "151-209": "Chinese Philosophy Text Digitalization Project",
    "152-1": "3rd ed., 2013",
    "152-2": "3rd ed., 2012",
    "152-25": "2015",
    "152-28": "1994",
    "152-42": "2010",
    "152-71": "Foreign Languages Press, 1960",
    "152-77": "trans. Karen S. Kingsbury, 2017",
    "152-84": "1944",
    "152-98": "2016",
    "152-114": "Foreign Languages Press, 1968",
    "152-115": "2014",
    "152-127": "2019",
    "152-137": "2021",
    "152-147": "2006",
    "152-148": "2022",
    "152-150": "2020",
    "152-152": "2017",
    "152-157": "2021",
    "154-1": "2nd ed., 2001",
    "154-2": "2022",
    "154-3": "2012",
    "154-12": "2005",
    "154-16": "1955",
    "154-42": "2021",
    "154-55": "2nd ed., 2001",
    "154-61": "2019",
    "154-64": "1997",
    "154-65": "2021",
    "154-68": "2013",
    "154-69": "2020",
    "154-75": "1997",
    "154-78": "2017",
    "154-79": "1988",
    "154-84": "1999",
    "154-85": "Yutaka Ibara, 1918",
    "154-88": "2014",
    "155-1": "1992",
    "155-2": "2nd ed., 2006",
    "155-3": "3rd ed., 2013",
    "155-4": "2009",
    "155-5": "2010",
    "155-8": "1998",
    "155-9": "1992",
    "155-13": "2nd ed., 2006",
    "155-14": "1992",
    "155-17": "1991",
    "155-28": "1995",
    "155-40": "1994",
    "155-51": "1996",
    "155-59": "2005",
    "155-82": "1999",
    "165-1": "3rd ed., 2012",
    "165-2": "2017",
    "165-3": "2nd ed., 2010",
    "165-51": "2002",
    "165-59": "2007",
    "266-7": "5th ed., 2012",
    "266-14": "1996",
    "266-35": "1991",
    "266-36": "Longmans Southern Africa, 1968",
    "266-46": "1988",
    "266-48": "Ravan Press, 1984",
    "266-51": "University of Tennessee Press, 2000",
    "336-1": "trans. C. Edwards, 2000",
    "336-2": "trans. J.C. Yardley, 2008",
    "336-3": "trans. R. Fagles, 2010",
    "336-4": "2013",
    "336-6": "2008",
    "336-7": "2010",
    "336-8": "3rd ed., trans. B.W.J.G. Wilson, 2023",
    "336-9": "1996",
    "336-10": "1998",
    "336-11": "2012",
    "336-12": "1990",
    "336-19": "1988",
    "336-20": "2nd ed., 2018",
    "336-23": "University of Chicago website",
    "336-25": "trans. Ian Scott-Kilvert, 1987",
    "336-28": "2002",
    "336-32": "2003",
    "336-33": "1997",
    "336-36": "trans. J.P. Sullivan, 1986",
    "336-39": "1994",
    "336-41": "trans. John Davie, 2007",
    "336-42": "1966",
    "336-51": "2020",
    "336-54": "2005",
    "390-4": "2004",
    "390-9": "2014",
    "390-13": "2003",
    "390-14": "2005",
    "390-21": "2013",
    "390-22": "1995",
    "390-23": "1989",
    "390-30": "1991",
    "390-31": "2006",
    "390-36": "2018",
    "390-37": "2017",
    "134-old-01": "1986",
    "134-old-02": "2001",
    "134-old-03": "2010",
    "134-old-04": "1974",
    "134-old-05": "1988",
    "134-old-06": "1990",
    "134-old-07": "Revised ed., 1971/1897",
    "134-old-08": "1997",
    "134-old-09": "2003",
    "134-old-10": "1976",
    "134-old-11": "1997",
    "134-old-12": "Columbia University Press",
    "134-old-13": "1991",
    "134-old-14": "1996",
    "134-old-15": "1989",
    "134-old-16": "1989",
    "134-old-17": "1992",
    "134-old-18": "2011",
    "134-old-19": "1992",
    "134-old-20": "1989",
    "134-old-21": "2001",
    "134-old-22": "1991",
    "343-old-01": "trans. David Gerard, 1976",
    "343-old-02": "2011",
    "343-old-03": "1983",
    "343-old-04": "2011",
    "343-old-05": "1998",
    "343-old-06": "trans. John and Anne C. Tedeschi, 2013",
    "343-old-07": "trans. John and Anne C. Tedeschi, 1996",
    "357-old-01": "2009",
    "357-old-02": "2011",
    "357-old-03": "2017",
    "357-old-04": "2010",
    "357-old-05": "2015",
    "357-old-06": "2013",
    "357-old-07": "Wikisource",
    "357-old-08": "2017",
    "357-old-09": "2015",
    "357-old-10": "2012",
    "357-old-11": "2014",
    "357-old-12": "2008",
    "357-old-13": "2011",
    "365-old-01": "2012",
    "365-old-02": "3rd ed., 2004",
    "365-old-03": "2012",
    "365-old-04": "2008",
    "365-old-05": "2004",
    "365-old-06": "2013",
    "365-old-07": "1st ed., 2009",
    "365-old-08": "2010",
    "365-old-09": "1977",
    "365-old-10": "2013",
    "365-old-11": "1st ed., 1997",
    "365-old-12": "2013"
  };

  // Corrections to abbreviated portions, in intake order for each book. Null retains the intake text.
  const portions = {
    "132-2": ["Preface","pp. 5–22","pp. 54–92","pp. 282–314","pp. 314–41","review pp. 5–70"],
    "132-6": ["Book 1, chs. 1–15 and 62–64","Book 3, chs. 6–15 and 20–33","Book 10, chs. 2–3, 6–16 and 34–40","Book 15, chs. 1–19","Book 6, chs. 1–18 and 43–58"],
    "132-7": ["The Deified Augustus","Nero","review The Deified Augustus","The Deified Vespasian","The Deified Titus","Domitian"],
    "132-8": [null,null,null,null,null,"review pp. 1–9","review pp. 242–74","review pp. 275–306",null],
    "132-26": ["Book 22, pp. 122–29, 136–40 and 144–52"],
    "132-28": ["Book 28, sections 40–45"],
    "132-44": ["Brutus, chs. 1–20"],
    "132-108": ["Book 2, ch. 29 and ch. 30, sections 1–2"],
    "151-82": ["The schedule lists Watson’s English translation alongside a Chinese text from the Chinese Text Project. No page range given."],
    "151-90": ["Introduction on Wu Zhao’s female political ancestors"],
    "151-94": ["English and Chinese texts"],
    "152-98": ["pp. vii–xii, 3–40, 191–211 and 219–32"],
    "152-115": ["Preface and chs. 1–3"],
    "152-150": ["Selections, pages unspecified"],
    "154-68": ["The Monster Takes a Bride, pp. 137–167"],
    "154-79": ["Introduction and Adult Years, pp. ix–xxi and 71–108","entire book"],
    "155-4": ["Book II, ch. 15","Book II, ch. 1","Book II, ch. 2","Book II, ch. 3"],
    "155-14": [null,null,"New Theses, Six — The Barbarians’ Nature"],
    "155-59": ["Excerpt, pages unspecified"],
    "165-59": ["Excerpts, pages unspecified"],
    "266-14": [null,null,null,"Biko’s Inquest, 1977"],
    "336-1": ["The Deified Augustus, pp. 43–97","Nero, sections 31 and 38, pp. 211–212 and 217","The Life of Nero, pp. 195–227"],
    "336-2": ["1.1–15, pp. 1–11","15.38–44, pp. 356–360","12.64–14.65, pp. 266–337","15.32–16.35, pp. 353–393"],
    "336-3": ["1.1–367 and Book 6, pp. 47–57 and 182–212","Book 8 and 12.915–end, pp. 241–265 and 381–386"],
    "336-8": [null,"Ludi Saeculares inscriptions and Horace’s Carmen Saeculare","Social legislation, pp. 353–372"],
    "336-23": ["2.59–93"],
    "336-28": ["Preface and chs. 1 and 30","chs. 11 and 33"],
    "336-41": ["Excerpts from On Mercy (De Clementia)"],
    "390-23": ["Michel Foucault’s History of Culture"]
  };

  function combine(values) {
    if (values.length > 1 && values.every(v => /^Chapter [0-9.]+$/.test(v))) {
      const numbers = values.map(v => v.slice(8));
      const spans = [];
      for (let i = 0; i < numbers.length; i++) {
        const first = i;
        while (/^\d+$/.test(numbers[i]) && +numbers[i + 1] === +numbers[i] + 1) i++;
        spans.push(first === i ? numbers[i] : numbers[first] + '–' + numbers[i]);
      }
      return 'Chs. ' + spans.join(', ');
    }
    return values.join(' · ');
  }
  const meetings = intake('mit/book-meetings');
  const entries = intake('mit/books');
  assert.equal(meetings.length, 498);
  assert.equal(entries.length, 160);
  const readings = entries.map(b => {
    const key = b.book_id;
    const rows = meetings.filter(m => m.book_id === key);
    assert.equal(new Set(rows.map(r => r.meeting)).size, Number(b.distinct_locators));
    if (portions[key]) assert.equal(portions[key].length, rows.length, key);
    const groups = new Map();
    const sessions = new Set();
    for (const [i, m] of rows.entries()) {
      assert.equal(m.url, b.url);
      assert.equal(m.term, b.term);
      assert.equal(m.course, b.course);
      assert.equal(m.book_title, b.book_title);
      const short = m.meeting.split(':')[0].replace(/^session /i, '');
      sessions.add(short);
      // OCW labels Spence as required secondary reading in sessions 6 and 12.
      // The optional heading above it applies to the primary sources.
      const status = key === '152-2' ? 'scheduled' : m.schedule_status;
      const mark = [sessions.size > 1 || +b.distinct_locators > 1 ? short : '',
        status !== 'scheduled' && b.schedule_status.includes(',') ? status : ''].filter(Boolean).join(' ');
      const span = portions[key]?.[i] ?? m.portion_or_pointer;
      const label = span === 'see meeting entry' ? 'Extent unspecified' : span.replace(/[.,]$/, '').replace(/pp\.(?=\d)/g, 'pp. ');
      if (!groups.has(mark)) groups.set(mark, []);
      groups.get(mark).push(label);
    }
    const locator = sessions.size === 1 ? b.first_schedule_locator :
      b.course === '21H.390' ? [...sessions].join(', ') : 'Sessions ' + [...sessions].join(', ');
    const portion = [...groups].map(([mark, spans]) => (mark ? mark + ' — ' : '') + combine(spans)).join(' • ');
    return {
      id: 'mit-' + key, path: path.id, course: courseId(b.course),
      author: b.author_editor_or_contributor, title: b.book_title, edition: editions[key],
      isbn: b.isbn_as_printed, status: key === '152-2' ? 'required secondary reading' : b.schedule_status,
      portion, locator, source: b.url, work_id: '', provenance: b.provenance
    };
  });
  append(path, courses, readings, gaps);

  const other = {
    id: 'mit-history-other', school: path.school, title: 'Other sections',
    cohort: '2012–18 schedules and a Fall 2025 course listing', kind: 'collection',
    expected_courses: 5, expected_credits: 0, catalog: path.catalog,
    scope: 'These electives and seminars show other choices for MIT History students. Four earlier schedules identify 54 books or source volumes. The Fall 2025 Literature supplement also names the novel read in Three Kingdoms. Each list belongs to the term shown.'
  };
  const historical = intake('follow-up/mit/historical-books');
  assert.equal(historical.length, 54);
  const terms = intake('follow-up/mit/term-evidence');
  const term = terms.find(r => r.course === '21H.352J' && r.term === 'Fall 2025');
  const original = new Set(courses.map(c => c.code));
  const options = [...new Set(historical.map(r => r.course))].map((code, i) => {
    assert(!original.has(code));
    const c = historical.find(r => r.course === code);
    return {
      path: other.id, order: i + 1, course: courseId(code), code,
      requirement_slot: c.major_slot_type === 'elective' ? 'Elective choice' : 'Seminar choice',
      credits: '', placement: code === '21H.365' ? 'The 2025–26 registrar uses the title Minorities and Majorities in the Middle East.' : 'Earlier OpenCourseWare schedule',
      title: c.course_title, term: c.term, instructor: c.instructor, source: c.source_url
    };
  });
  options.push({
    path: other.id, order: options.length + 1, course: courseId(term.course), code: term.course,
    requirement_slot: 'Seminar choice', credits: '', placement: 'Cross-listed as 21L.492, 21G.042 and CMS.359',
    title: 'Three Kingdoms: From History to Fiction, Comic, Film, and Game',
    term: term.term, instructor: term.instructor, source: term.reading_source_url
  });
  const additional = historical.map(b => ({
    id: 'mit-' + b.id, path: other.id, course: courseId(b.course), author: b.author_or_editor, title: b.title,
    edition: editions[b.id], isbn: b.isbn_as_listed, status: b.status,
    portion: b.assigned_portion, locator: b.source_locator, source: b.source_url,
    work_id: '', provenance: b.provenance
  }));
  additional.push({
    id: 'mit-352j-fa25', path: other.id, course: courseId(term.course), author: '', title: term.title,
    edition: term.edition, isbn: '', status: term.status, portion: term.extent, locator: term.reading_source_locator,
    source: term.reading_source_url, work_id: '', provenance: term.provenance
  });
  assert.equal(new Set([...readings, ...additional].map(r => r.id)).size, 215);
  assert(options.every(c => !original.has(c.code)));
  const questions = [
    ['', 'The four older reading schedules cannot establish what later sections assigned.'],
    [courseId(term.course), 'The Fall 2025 course listing specifies translated chapters. The translation, chapter numbers and full reading calendar remain unknown.']
  ].map(([course, description]) => ({path: other.id, course, description}));
  append(other, options, additional, questions);
}
