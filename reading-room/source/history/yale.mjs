// Join Yale's dated Global path and the remaining lecture and summer lists.
import assert from 'node:assert/strict';
import {intake} from './intake.mjs';

// Some Yale cells use CSV quoting inside the TSV. Keep the original line for
// the edition notes, stable reading IDs and per-row provenance.
function read(name) {
  return intake(name).map((r, i) => {
    const fields = Object.entries(r).map(([key, value]) => [key,
      value.startsWith('"') && value.endsWith('"') ? value.slice(1, -1).replaceAll('""', '"') : value]);
    return {...Object.fromEntries(fields), line:i + 2};
  });
}

const header = {
  "degree-paths": ["id","school","title","cohort","kind","expected_courses","expected_credits","catalog","scope"],
  "degree-path-courses": ["path","order","course","requirement_slot","credits","placement","code","title","term","instructor","source"],
  "degree-path-readings": ["id","path","course","author","title","edition","isbn","status","portion","locator","source","work_id","provenance"],
  "degree-path-gaps": ["path","course","description"]
};

export function addYale(paths, allCourses, allReadings, allGaps, copies) {
  const seen = new Set();
  function append(path, courses, readings, gaps) {
    const coursesById = new Set(courses.map(r => r[2]));
    assert.equal(coursesById.size, path[5]);
    assert.equal(courses.reduce((total, r) => total + Number(r[4]), 0), path[6]);
    for (const row of readings) {
      assert(coursesById.has(row[2]) && row[1] === path[0]);
      assert(!seen.has(row[0]), row[0]);
      seen.add(row[0]);
      assert(row[4] && row[7] && row[9] && row[10].startsWith('https://') && row[12]);
    }
    function record(file, row) {
      const keys = header[file];
      assert.equal(row.length, keys.length);
      assert(row.every(value => value !== undefined && !/[\t\n\r]/.test(value)));
      assert(row.at(-1));
      return Object.fromEntries(keys.map((key, i) => [key, row[i]]));
    }
    paths.push(record('degree-paths',path));
    allCourses.push(...courses.map(r => record('degree-path-courses', r)));
    allReadings.push(...readings.map(r => record('degree-path-readings', r)));
    allGaps.push(...gaps.map(r => record('degree-path-gaps', r)));
  }

  const candidates = [...read('third-pass/yale/new-book-readings'), ...read('follow-up/yale/new-book-readings')];
  const route = read('third-pass/yale/recent-global-path');
  const sources = read('follow-up/yale/new-course-sources');
  const evidence = read('third-pass/yale/offering-evidence');
  const globalPath = ["yale-history-global-2024-2026","Yale University","History BA — Global track, 2024–2026","Summer 2024 to Summer 2026 offerings and two senior essay terms","multi_term_illustrative_selection_conditional",12,12,"https://catalog.yale.edu/ycps/subjects-of-instruction/history/","This conditional example combines ten taught courses with a two-term senior essay. Yale requires five of six regions, two preindustrial courses and two 3000-level History seminars. Several placements need department approval. The reading list includes 18 entries from a draft and four optional volumes."];
  const otherPath = [
    'yale-history-other', 'Yale University', 'Other sections', '2007–2011 and 2025–2026',
    'collection', 14, 0, 'https://oyc.yale.edu/history',
    'Nine recorded courses, one economic history syllabus and four summer reading lists. The 15 proposed readings for Russian Rulers come from a cancelled course. The published calendar for China in Modern Wars and Conflicts may belong to an earlier year.'
  ];
  const num = n => String(n).padStart(3, '0');

  // Explicitly align the old J seminar with the 2025 PDF. The later section was cancelled.
  // Columns are offering key, stable slug, proposed use, and evidence for the placement.
  const slots = [
    ["Yale-P3-AZTEC", "yale-anth-s264e-su24", "Possible second preindustrial credit or Latin America course", "The Director of Undergraduate Studies must approve History credit and the proposed designations for this archaeology course."],
    ["Yale-P3-TRAVEL", "yale-hist-s154e-su24", "Possible Latin America or preindustrial course", "The roster confirms the course. Only a draft schedule survives. Its meeting time and History designations remain unverified."],
    ["Yale-P3-RADICAL", "yale-afst-s310e-su24", "Possible Africa course", "The Director of Undergraduate Studies must approve this outside course and regional credit. It also covers the Caribbean and United States. It met Tue/Thu 13:00–16:15."],
    ["Yale-P3-DRST5", "yale-drst-005-fa24", "Europe and first preindustrial course", "The History department confirms both designations. The shared syllabus covers the History part of Directed Studies."],
    ["Yale-P3-DRST6", "yale-drst-006-sp25", "Europe", "The History department confirms European history credit. The shared syllabus covers the History part of Directed Studies."],
    ["S173", "yale-hist-s173-su25", "U.S. history elective with Caribbean material", "The History cross-list appears on the course schedule. Tue/Thu 09:00–12:15 precedes HIST S268J."],
    ["S3768", "yale-hist-s268j-su25", "Possible second departmental seminar", "The Summer 2025 syllabus uses the former J seminar designation. Its status under the new 3000-level rule remains unverified. Tue/Thu 13:00–16:15 follows HIST S173. The later HIST S3768 section was cancelled."],
    ["Yale-P3-AMERICA", "yale-hist-1122-fa25", "U.S. history", "The public syllabus lists thirteen main book readings and two optional textbooks for background."],
    ["Yale-P3-COMPUTING", "yale-hist-2423-sp26", "Possible Asia course", "This transpacific course carries History credit. The regional designation may depend on the student’s paper. Its seminar format carries a 2000-level number."],
    ["S3174", "yale-hist-s3174-su26", "3000-level departmental seminar and U.S. history", "The published syllabus matches the Summer 2026 roster. Enrollment closed. Ancient Empires met at the same time and is excluded."],
    ["", "yale-hist-4995", "Senior essay, first research credit", "The two-term essay option begins with a subject and sources chosen by the student."],
    ["", "yale-hist-4996", "Senior essay, second research credit", "Independent research continues with the same essay."]
  ];
  const gaps = [
    ["", "The two courses outside History need approval. The proposed coverage of Africa, Asia and Latin America, the second preindustrial credit and one seminar equivalence remain open. Yale normally requires two History courses before declaration."],
    ["", "The Summer 2024 Session B meeting times could conflict. The example counts only the two History credits of Directed Studies. Its four literature and philosophy credits fall outside this major."],
    ["yale-anth-s264e-su24", "The schedule abbreviates several readings. The six additional source volumes were identified from their authors and titles. Their ISBNs identify available editions. Yale gives no binding or ISBN. The Matos Moctezuma item remains ambiguous."],
    ["yale-hist-s154e-su24", "Yale labels this schedule a draft and leaves page ranges open. “Voyage” by Hans Sloane lacks enough detail to identify the assigned source."],
    ["yale-afst-s310e-su24", "Yale’s syllabus spans multiple regions. The source list alone cannot establish Africa credit."],
    ["yale-drst-005-fa24", "Yale supplies several readings as PDFs without identifying the edition or the precise selections from Alfarabi and Maimonides."],
    ["yale-drst-006-sp25", "The spring syllabus assigns excerpts from both Wollstonecraft works without giving page ranges. It does not identify editions for some course PDFs."],
    ["yale-hist-s173-su25", "The Stowe assignment prints “40-4” as the last chapter range. Archival materials and individual research extend beyond these books."],
    ["yale-hist-s268j-su25", "The reading list comes from the Summer 2025 syllabus. Students could vary how much Evola they read."],
    ["yale-hist-1122-fa25", "The chapters from Huckleberry Finn and selections from Radical Reconstruction are unspecified. Films, letters and other separate documents fall outside this book list."],
    ["yale-hist-2423-sp26", "Week 13 leaves another required reading unnamed. The separately recommended bibliography is outside this list."],
    ["yale-hist-s3174-su26", "The syllabus gives no page range for Martucci or Fildes."],
    ["yale-hist-4995", "Each student builds a bibliography around an individual research question."],
    ["yale-hist-4996", "The final bibliography depends on the student’s research."]
  ].map(r => [globalPath[0], ...r]);

  // Manual review against the cited PDF pages. Separate edition from portion,
  // add the exact ranges where available and point directly at the assignment page.
  // The title guard prevents a changed source row from receiving another book's annotations.
  const review = {
    "yale-anth-s264e-su24-l098": {"title":"The Aztecs","edition":"Thames and Hudson, 3rd ed. (2009)","isbn":"9780500287910","portion":"Sessions 2, 3, 5 and 6 cover chs. 1–5. Sessions 8–11 and 13 cover chs. 7, 8, 6, 9 and 10–11 in that order."},
    "yale-anth-s264e-su24-l099": {"title":"Everyday Life in the Aztec World","edition":"Cambridge University Press, 2021","isbn":"9780521736220","portion":"Sessions 2, 5, 7, 8, 9 and 11 cover chs. 1, 10, 3 and 5, 6–7, 4 and 8, then 2 and 9."},
    "yale-anth-s264e-su24-l100": {"title":"The Oxford Handbook of the Aztecs","edition":"Oxford University Press, print reference","isbn":"9780199341962"},
    "yale-hist-s154e-su24-l055": {"title":"The Interesting Narrative of the Life of Olaudah Equiano, or Gustavus Vassa, the African","portion":"Pages and edition unspecified. The date 1745 printed in the syllabus is not the publication date.","work":"equiano"},
    "yale-afst-s310e-su24-l063": {"title":"Black Marxism: The Making of the Black Radical Tradition","edition":"3rd ed. (2021)","removeEditionPart":0},
    "yale-afst-s310e-su24-l064": {"title":"Black Movements in America","edition":"1997","removeEditionPart":0},
    "yale-afst-s310e-su24-l065": {"title":"Africa in the World: Capitalism, Empire, Nation-State","edition":"2014","removeEditionPart":0},
    "yale-afst-s310e-su24-l068": {"title":"Black Reconstruction in America","edition":"1935","removeEditionPart":0},
    "yale-afst-s310e-su24-l072": {"title":"I Write What I Like","edition":"1978","removeEditionPart":0},
    "yale-afst-s310e-su24-l073": {"title":"Unity and Struggle","edition":"1979","removeEditionPart":0},
    "yale-drst-005-fa24-l002": {"title":"The New Oxford Annotated Bible: New Revised Standard Version","edition":"5th ed. (2018), Oxford","removeEditionPart":0},
    "yale-drst-005-fa24-l003": {"title":"The History","edition":"David Grene trans. (1987), University of Chicago Press","portion":"I.1–91, II.35–41, III.27–38, 61–89, VI.94–120, VII.1–60, 99–105, 129–163, 184–187, VII.201–VIII.125 and VIII.140–144","page":2},
    "yale-drst-005-fa24-l004": {"title":"History of the Peloponnesian War","edition":"Rex Warner trans. (1971), Penguin","portion":"I.1–23, 66–97, 125–146, II.1–65, III.36–50, 81–84, V.84–116, VI.6–32, 47–61, 88–93 and VII.50–87","page":2},
    "yale-drst-005-fa24-l005": {"title":"Republic","edition":"Tom Griffith trans. (2000), Cambridge University Press","removeEditionPart":0,"page":2},
    "yale-drst-005-fa24-l006": {"title":"Politics","edition":"Carnes Lord trans., 2nd ed. (2013), University of Chicago Press","portion":"Books I and III in full, II.1–8, IV.1–12, V.1–5 and VII.1–9, 13–15","page":2},
    "yale-drst-005-fa24-l007": {"title":"Histories","portion":"I.1–6, III.1–6, 10–11, 30–32, 77–81, VI.2–18, 25–26, 36–39, 41–58, X.2 and XI.19. PDF edition unspecified."},
    "yale-drst-005-fa24-l008": {"title":"The Rise of Rome: Books 1–5","edition":"T. J. Luce trans. (1998), Oxford","portion":"Preface, I.1–21, 46–60, II.1–13, 23–33, 54–61, IV.1–7, 58–61 and all of book V","page":3},
    "yale-drst-005-fa24-l010": {"title":"The Annals of Imperial Rome","edition":"Michael Grant trans. (1996), Penguin","removeEditionPart":0,"page":3},
    "yale-drst-005-fa24-l011": {"title":"City of God","edition":"Henry Bettenson trans. (2004), Penguin","portion":"Book I preface, I.1–4, 14–21, IV.3–4, V.1–4, 8, 12–19, 24–25, VIII.5–11, XI.1, XII.1–14, XIV.1–6, 11–21, 28, XV.1, 4, 6, XVIII.4, 49–53 and XIX.7, 10–21, 24–28","page":3},
    "yale-drst-005-fa24-l015": {"title":"Treatise on Law","edition":"Richard J. Regan trans. (2000), Hackett","removeEditionPart":0,"page":4},
    "yale-drst-006-sp25-l016": {"title":"Selected Political Writings","edition":"David Wootton ed., Hackett","removeEditionPart":0,"page":2},
    "yale-drst-006-sp25-l018": {"title":"Leviathan","edition":"Edwin Curley ed. (1994), Hackett","removeEditionPart":0,"page":2},
    "yale-drst-006-sp25-l019": {"title":"Second Treatise of Government","edition":"C. B. Macpherson ed. (1980), Hackett","portion":"Chs. 1–5, 6 (§§52–64), 7 (§§86–94), 8 (§§95–101, 113–122), 9–14, 18 and 19 (§§211–231, 240–243)","page":2},
    "yale-drst-006-sp25-l020": {"title":"The Major Political Writings of Jean-Jacques Rousseau: The Two Discourses and the Social Contract","edition":"John T. Scott ed. (2014), University of Chicago Press","removeEditionPart":0,"page":2},
    "yale-drst-006-sp25-l022": {"title":"Reflections on the Revolution in France","edition":"Conor Cruise O'Brien ed., Penguin","removeEditionPart":0,"page":2},
    "yale-drst-006-sp25-l023": {"title":"A Vindication of the Rights of Men and a Vindication of the Rights of Women","edition":"Janet Todd ed., Oxford","removeEditionPart":0,"page":2},
    "yale-drst-006-sp25-l024": {"title":"Democracy in America","edition":"Harvey Mansfield and Delba Winthrop trans. (2000), University of Chicago Press","portion":"Vol. I introduction, part I chs. 2–4 and township sections of ch. 5, part II chs. 1, 3–4, 6–9. Vol. II notice, part II chs. 1–5, 8–10, 20, part IV chs. 6–8.","page":2},
    "yale-drst-006-sp25-l025": {"title":"The Portable Frederick Douglass","edition":"Penguin edition","portion":"Narrative chs. 1 and 10 (pp. 15–19, 53–71) and four speeches (pp. 195–222, 292–302, 364–376, 491–494)","page":3},
    "yale-drst-006-sp25-l026": {"title":"Selected Writings","edition":"Lawrence H. Simon ed. (1994), Hackett","removeEditionPart":0,"page":3},
    "yale-drst-006-sp25-l027": {"title":"On the Genealogy of Morals","edition":"Walter Kaufmann trans., Vintage","removeEditionPart":0,"page":3},
    "yale-drst-006-sp25-l028": {"title":"The Souls of Black Folk","edition":"Penguin Classics","removeEditionPart":0,"page":3},
    "yale-drst-006-sp25-l029": {"title":"The Origins of Totalitarianism","edition":"Harcourt","removeEditionPart":0,"page":3},
    "yale-hist-s173-su25-l006": {"title":"The Allure of the Archives","edition":"Yale University Press, 2013","removeEditionPart":1,"page":3},
    "yale-hist-s173-su25-l007": {"title":"Silencing the Past: Power and the Production of History","edition":"Beacon Press, 1995","removeEditionPart":1,"page":3},
    "yale-hist-s173-su25-l008": {"title":"Narrative of the Life of Frederick Douglass, an American Slave, Written by Himself","edition":"Boston, 1845","removeEditionPart":0,"work":"douglass"},
    "yale-hist-s173-su25-l009": {"title":"The Slave Ship: A Human History","edition":"Penguin, 2008","removeEditionPart":1,"page":3},
    "yale-hist-s173-su25-l010": {"title":"Slave Law and the Politics of Resistance in the Early Atlantic World","edition":"Harvard University Press, 2018","removeEditionPart":1,"page":3},
    "yale-hist-s173-su25-l011": {"title":"Generations of Captivity: A History of African American Slaves","edition":"Harvard University Press, 2003","removeEditionPart":1,"page":3},
    "yale-hist-s173-su25-l012": {"title":"Soul by Soul: Life Inside the Antebellum Slave Market","edition":"Harvard University Press, 1999","removeEditionPart":1,"page":4},
    "yale-hist-s173-su25-l014": {"title":"Middle Passage: White Ships/Black Cargo","edition":"Dial Books, 1995","removeEditionPart":0},
    "yale-hist-s173-su25-l015": {"title":"Yale and Slavery: A History","edition":"Yale University Press, 2024","removeEditionPart":2,"page":4},
    "yale-hist-s173-su25-l016": {"title":"Uncle Tom’s Cabin","edition":"Oxford edition 1998","removeEditionPart":1,"page":4},
    "yale-hist-s173-su25-l018": {"title":"Uncle Tom’s Cabin: or, Life Among the Lowly, A Domestic Drama in Six Acts","edition":"S. French, [185-?]","removeEditionPart":0},
    "yale-hist-s173-su25-l019": {"title":"A Key to Uncle Tom’s Cabin","edition":"Jewett, 1853","removeEditionPart":0},
    "yale-hist-s268j-su25-l071": {"title":"Left and Right: The Significance of a Political Distinction","edition":"University of Chicago Press, 1996","removeEditionPart":1},
    "yale-hist-s268j-su25-l072": {"title":"The Far Right Today","edition":"2019","portion":"Extent unspecified. The publication details in the syllabus are unverified."},
    "yale-hist-s268j-su25-l073": {"title":"A World After Liberalism: Five Thinkers Who Inspired the Radical Right","edition":"Yale University Press, 2021","removeEditionPart":1},
    "yale-hist-s268j-su25-l076": {"title":"Black Earth: The Holocaust as History and Warning","edition":"Penguin Books, 2015","removeEditionPart":1},
    "yale-hist-s268j-su25-l077": {"title":"Critical Race Theory: The Key Writings that Formed the Movement","edition":"1995","removeEditionPart":1},
    "yale-hist-s268j-su25-l078": {"title":"Two Cheers for Capitalism","edition":"Basic Books, 1978","removeEditionPart":1},
    "yale-hist-s268j-su25-l079": {"title":"Manifesto for a European Renaissance","edition":"Arktos, 2012","removeEditionPart":0},
    "yale-hist-1122-fa25-l030": {"title":"Common Sense and Related Writings","edition":"Bedford","removeEditionPart":0},
    "yale-hist-1122-fa25-l031": {"title":"The Federalist Papers","edition":"Signet Classics","removeEditionPart":0},
    "yale-hist-1122-fa25-l032": {"title":"The Anti-Federalist Papers and the Constitutional Convention Debates","edition":"Signet Classics","removeEditionPart":0},
    "yale-hist-1122-fa25-l033": {"title":"The Essential Hamilton","edition":"Library of America","portion":"Excerpts on public credit and the national bank, a farewell address draft for Washington and letters to Bayard and Sedgwick"},
    "yale-hist-1122-fa25-l034": {"title":"Alexis de Tocqueville’s Democracy in America","edition":"Bedford","portion":"Introduction pp. 1–29. Vol. I introduction and chs. 4–7, 10 (pp. 37–43, 56–81, 91–96). Vol. II preface and chs. 18–21, 23, 26–27, 29–30, 33 (pp. 96–98, 116–129, 131–134, 140–145, 149–154, 162–167)."},
    "yale-hist-1122-fa25-l035": {"title":"Narrative of the Life of Frederick Douglass, an American Slave","edition":"1845 original","removeEditionPart":1,"work":"douglass"},
    "yale-hist-1122-fa25-l036": {"title":"Apostles of Disunion: Southern Secession Commissioners and the Causes of the Civil War","edition":"University of Virginia Press, 2001","removeEditionPart":0,"work":"dew"},
    "yale-hist-1122-fa25-l037": {"title":"Radical Reconstruction: A Brief History with Documents","edition":"Bedford (2016)","removeEditionPart":0},
    "yale-hist-1122-fa25-l042": {"title":"Strategies for Freedom","edition":"1976 original","removeEditionPart":0},
    "yale-hist-2423-sp26-l092": {"title":"Island Tinkerers: Innovation and Transformation in the Making of Taiwan’s Computing Industry","edition":"MIT Press (2025)","removeEditionPart":0},
    "yale-hist-s3174-su26-l058": {"title":"Devices and Desires: Gender, Technology, and American Nursing","edition":"University of North Carolina Press, 2000","removeEditionPart":1},
    "yale-hist-s3174-su26-l059": {"title":"The Shock of the Old: Technology and Global History since 1900","edition":"Profile Books, 2006","removeEditionPart":1},
    "yale-hist-s3174-su26-l060": {"title":"Museums and the Shaping of Knowledge","edition":"Routledge, 1992","removeEditionPart":1},
    "yale-hist-s3174-su26-l061": {"title":"Making Sense of Medicine: Material Culture and the Reproduction of Medical Knowledge","edition":"Intellect, 2022","removeEditionPart":1},
    "yale-hist-s3174-su26-l062": {"title":"The Whale and the Reactor: A Search for Limits in an Age of High Technology","edition":"University of Chicago Press, 1988","removeEditionPart":1},
    "yale-hist-s3174-su26-l063": {"title":"Drawing Blood: Technology and Disease Identity in Twentieth-Century America","edition":"1997","removeEditionPart":1},
    "yale-hist-s3174-su26-l064": {"title":"Technology in the Hospital: Transforming Patient Care in the Early Twentieth Century","edition":"Johns Hopkins University Press, 1995","removeEditionPart":2},
    "yale-hist-s3174-su26-l065": {"title":"Hearing Happiness: Deafness Cures in History","edition":"University of Chicago Press, 2020","removeEditionPart":3},
    "yale-hist-s3174-su26-l066": {"title":"Seizing the Means of Reproduction","edition":"Duke University Press, 2012","removeEditionPart":1},
    "yale-hist-s3174-su26-l067": {"title":"The Myth of the Perfect Pregnancy: A History of Miscarriage in America","edition":"Oxford University Press, 2020","removeEditionPart":1},
    "yale-hist-s3174-su26-l069": {"title":"Perfect Motherhood: Science and Childrearing in America","edition":"2006","removeEditionPart":1},
    "yale-hist-s3174-su26-l070": {"title":"Breasts, Bottles, and Babies: A History of Infant Feeding","edition":"Edinburgh University Press, 1986","removeEditionPart":1}
  };
  const additions = [
    ["joyce", "Julia A. Hendon and Rosemary A. Joyce (eds.)", "Mesoamerican Archaeology: Theory and Practice", "Blackwell", "9780631230519", "Assigned chapter", "Rosemary A. Joyce, “Mesoamerica: A Working Model for Archaeology”", "p. 3, session 3"],
    ["terraciano", "Jeanette Favrot Peterson and Kevin Terraciano (eds.)", "The Florentine Codex: An Encyclopedia of the Nahua World in Sixteenth-Century Mexico", "University of Texas Press, 2019", "9781477318409", "Assigned introduction with suggested chapter", "Kevin Terraciano’s introduction on Nahua culture. His chapter 3 on book 12 is suggested.", "p. 3, session 4"],
    ["cordova", "Carlos E. Cordova", "The Lakes of the Basin of Mexico: Dynamics of a Lacustrine System and the Evolution of a Civilization", "Springer, 2022", "9783031127328", "Scheduled reading, extent unspecified", "The syllabus gives the author and main title without identifying chapters or pages.", "p. 4, session 7"],
    ["burkhart", "Susan Schroeder, Stephanie Wood and Robert Haskett (eds.)", "Indian Women of Early Mexico", "University of Oklahoma Press", "9780806129600", "Optional chapters", "Louise M. Burkhart on Mexica women at home (session 8) and Frances Karttunen on Malinche (session 13). Both are suggested.", "p. 4, sessions 8 and 13"],
    ["boone", "Elizabeth Hill Boone and Walter D. Mignolo (eds.)", "Writing Without Words: Alternative Literacies in Mesoamerica and the Andes", "Duke University Press, 1994", "9780822313885", "Assigned chapter", "Elizabeth Hill Boone on Aztec pictorial histories, beginning on p. 50", "p. 4, session 10"],
    ["umberger", "Frances F. Berdan et al.", "Aztec Imperial Strategies", "Dumbarton Oaks, 1996", "9780884022114", "Assigned chapter", "Emily Umberger on art and imperial strategy in Tenochtitlan, pp. 85–106", "p. 4, session 12"]
  ];
  const globalCourses = [];
  const globalBooks = [];
  const included = new Set();
  for (const [i, [key, slug, requirement, placement]] of slots.entries()) {
    const r = route[i];
    const selected = candidates.filter(row => row.offering_key === key);
    assert.equal(selected.length, Number(r['book rows']));
    if (key) included.add(key);
    const url = key ? r['readings or rules URL'] : 'https://history.yale.edu/undergraduate/senior-essay';
    const title = key === 'Yale-P3-COMPUTING' ? selected[0].course_title : r.title;
    globalCourses.push([globalPath[0], r.slot, slug, requirement, 1, placement, r.course,
      title, r.term, selected[0]?.instructor || 'Individual adviser', url]);
    for (const row of selected) {
      assert.equal(row.source_url, url);
      const id = slug + '-l' + num(row.line);
      const edit = review[id] || {};
      if (edit.title) assert.equal(row.title, edit.title);
      const page = edit.page || row.locator.match(/\d+/)[0];
      const portion = edit.portion || row.extent.split('; ').filter((_, n) => n !== edit.removeEditionPart).join('; ');
      globalBooks.push([id, globalPath[0], slug, row.author, row.title, edit.edition || '',
        edit.isbn || '', row.status, portion, row.locator, url + '#page=' + page,
        edit.work || '', row.provenance]);
    }
    if (key === 'Yale-P3-AZTEC') {
      // Search terms and publisher checks for these six volumes are in yale-provenance.md.
      for (const [index, [id, ...data]] of additions.entries()) {
        globalBooks.push([slug + '-' + id, globalPath[0], slug, ...data,
          url + '#page=' + data.at(-1).match(/\d+/)[0], '', 'reading-room/web/data/yale-provenance.md#L' + (15 + index)]);
      }
    }
  }
  assert.equal(globalBooks.length, 125);
  append(globalPath, globalCourses, globalBooks, gaps);

  // Open Yale Courses. Group repeated assignments by portion while retaining their dates.
  // Where the source names no pages, leave the reading extent open.
  const sessions = read('yale/sessions');
  const books = read('yale/books');
  const historical = read('yale/courses');
  const path = otherPath[0];
  const courses = [];
  const readings = [];
  const limits = [[path, '', 'Some Open Yale Courses meetings have no published assignment field. Separate articles, films and individual research are outside this book list.']];
  const linked = {
    'hist-119': ['levine', 'why-war', 'dew', 'faust', 'march', 'foner', 'douglass',
      'gallagher', 'battle', 'alcott', 'johnson', 'redemption', 'gienapp', ''],
    'hist-202': ['ordinary', 'merriman', 'orwell', 'butcher', 'winter', 'germinal', '']
  };
  function sessionPortions(b) {
    const groups = new Map();
    const meetings = sessions.filter(s => s.offering_key === b.offering_key &&
      s.matched_book_title === b.book_title_as_listed);
    assert.deepEqual([...new Set(meetings.map(s => s.session))],
      b.session_ids_with_matching_assignment.split(',').filter(Boolean), b.book_title_as_listed);
    for (const s of meetings) {
      const citation = s.bibliographic_assignment_or_portion;
      const marker = citation.search(/\b(?:introduction|chapter[s]?\b|part[s]?\b|pp?\.\s*\d|books? [IVX0-9]|preface\b)/i);
      const short = marker >= 0 ? citation.slice(marker) :
        citation.replace(/\.$/, '').toLowerCase().endsWith(b.book_title_as_listed.toLowerCase()) ? 'No pages specified' : citation;
      if (!groups.has(short)) groups.set(short, new Set());
      groups.get(short).add(s.session.replace('lecture-', ''));
    }
    const parts = [...groups].map(([phrase, numbers]) =>
      (numbers.size === 1 ? 'Lecture ' : 'Lectures ') + [...numbers].join(', ') + ' — ' + phrase);
    if (b.assigned_item_in_host_if_named) parts.unshift(b.assigned_item_in_host_if_named);
    return parts.join(' · ');
  }
  for (const c of historical) {
    const slug = 'yale-oyc-' + c.offering_key;
    const region = c.historical_region + (c.catalog_preindustrial === 'yes' ? ', preindustrial' : '');
    const note = c.pages_with_assignment_field + ' of ' + c.linked_session_or_exam_pages +
      ' linked lecture or exam pages have an assignment field. The regional classification follows the catalog for this term.';
    courses.push([path, courses.length + 1, slug, region, '', note, c.course, c.title,
      c.term, c.instructor, c.syllabus_url]);
    const rows = books.filter(b => b.offering_key === c.offering_key);
    assert.equal(rows.length, Number(c.book_or_container_rows));
    for (const [i, b] of rows.entries()) {
      const work = linked[c.offering_key]?.[i] || (b.book_title_as_listed === 'Germinal' ? 'germinal' : '');
      const locator = b.locator + (b.session_ids_with_matching_assignment ? ' · ' +
        b.session_ids_with_matching_assignment.replaceAll('lecture-', 'lecture ').replaceAll(',', ', ') : '');
      readings.push([slug + '-l' + num(b.line), path, slug, b.author_or_editor_as_attributed,
        b.book_title_as_listed, b.edition_or_publication_as_listed, '', b.syllabus_status, sessionPortions(b),
        locator, b.source_url, work, b.provenance]);
    }
  }
  limits.push(
    [path, 'yale-oyc-hist-119', 'Teaching assistants chose additional documents for their sections. The syllabus gives Dew’s middle initial as R. The matching book lists Charles B. Dew.'],
    [path, 'yale-oyc-hist-202', 'The assigned Penguin translation of Germinal differs from the Havelock Ellis text available in the reader.'],
    [path, 'yale-oyc-hist-276', 'The public archive omits some lectures. The free translation of Germinal may differ from the assigned Penguin edition.'],
    [path, 'yale-oyc-clcv-205', 'The list keeps Yale’s spelling of the Plutarch title. The edition is unspecified.']
  );

  // All remaining named course books. The closed and cancelled listings have different statuses.
  const extras = [
    ['135a', 'yale-hist-135a-fa11', 'U.S. economic history', 'The cross-listed course required two introductory economics courses.'],
    ['S187', 'yale-hist-s187-su25', 'U.S. cultural history', 'The syllabus dates align with Summer 2025.'],
    ['S2252', 'yale-hist-s2252-su26', 'Cancelled course', 'Yale cancelled this section. These fifteen readings show what the instructor proposed.'],
    ['S2455', 'yale-hist-s2455-su26', 'Published syllabus, uncertain term', 'Yale links the syllabus to Summer 2026. The printed weekdays and dates match Summer 2025.'],
    ['Yale-P3-ANCIENT', 'yale-nelc-s1190-su26', 'Possible Middle East or preindustrial credit', 'History credit requires department approval. The class met at the same time as HIST S3174 in the Global example.']
  ];
  for (const [key, slug, label, placement] of extras) {
    assert(!included.has(key));
    const selected = candidates.filter(b => b.offering_key === key);
    const c = sources.find(s => s.offering_key === key) || evidence.find(s => s.offering_key === key);
    assert.equal(selected.length, Number(c.book_or_source_rows || c.book_rows));
    courses.push([path, courses.length + 1, slug, label, '', placement, c.course, c.course_title, c.term,
      c.instructor, c.syllabus_url || c.reading_source_url]);
    for (const b of selected) {
      const parts = b.extent.split('; ');
      let edition = '';
      if (key === 'Yale-P3-ANCIENT') {
        if ([75, 78, 84, 88].includes(b.line)) edition = parts.shift();
      } else if ([2,3,4,5,21,22,23,24,26,28,30,31,34,35,36,48,49,50,51,52,53,54,55,56].includes(b.line)) {
        edition = parts.pop();
      }
      const prefix = key === 'S2252' ? 'Cancelled course, proposed only · ' :
        key === 'S2455' ? 'Calendar unverified · ' : '';
      const page = b.locator.match(/\d+/)[0];
      readings.push([slug + '-l' + num(b.line), path, slug, b.author, b.title, edition, '',
        prefix + b.status, parts.join('; '), b.locator, b.source_url + '#page=' + page, '', b.provenance]);
    }
  }
  limits.push(
    [path, 'yale-hist-s187-su25', 'The selected chapter from Easy Riders, Raging Bulls was still undecided.'],
    [path, 'yale-hist-s2252-su26', 'The proposed Peter the Great entry gives no subtitle, edition or page range. The author published more than one work on this subject.'],
    [path, 'yale-hist-s2455-su26', 'The calendar does not establish which readings students received in 2026.'],
    [path, 'yale-nelc-s1190-su26', 'The cover misprints the Classics number and end date. The body of the schedule agrees with the roster.']
  );
  assert.equal(readings.length, 149);
  assert.equal(readings.length + globalBooks.length, candidates.length + books.length + additions.length);
  append(otherPath, courses, readings, limits);
}
