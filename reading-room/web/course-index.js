// The live shelf and the portable catalog both supply parsed public tables.
// Keep source records intact. A shared course number or book never joins two sections.
function additionalCourses(rows) {
  const all = [];
  const courses = new Map();
  const related = new Map();
  const indexed = (table,key='id') => new Map(rows(table).map(r=>[r[key],r]));
  const join = (...parts) => parts.filter(Boolean).join(' · ');
  const institution = name => name.replaceAll('–','-');
  const anonymous = new Set(['Not stated','Multiple lecturers','Various Teaching Staff',
    'Instructor unnamed in the syllabus','Instructor not listed']);
  const instructor = name => anonymous.has(name) ? '' : name;
  function add(id,collection,c,source,notes) {
    if (courses.has(id)) throw Error('Duplicate course '+id);
    const course = {id,collection,school:c.school,code:c.code,title:c.title || c.code,
      term:c.term,instructor:instructor(c.instructor),source,notes,readings:[],assignments:[]};
    all.push(course);
    courses.set(id,course);
    return course;
  }
  function match(id,c,source) {
    const course = courses.get(id);
    if (!course || institution(course.school)!==institution(c.school) ||
        course.code!==c.code || course.term!==c.term || course.title!==c.title ||
        (source && course.source!==source)) throw Error('Mismatched offering '+id);
    return course;
  }
  function reading(course,r,source,key) {
    const item = {title:r.title,author:r.author,status:r.status,
      when:join(r.date,r.portion,r.edition,r.locator),source};
    course.readings.push(item);
    if (key) related.set(course.id+'/'+key,item);
  }

  // The Grinnell degree and further-reading lists split some sections across
  // paths. Join only those reviewed pairs and preserve each row's own status.
  const paths = indexed('degree-paths');
  const further = new Map([['grinnell-100','g100fa20'],['grinnell-202','g202fa22'],
    ['grinnell-342','g342sp23'],['grinnell-212','g212fa23']]);
  const history = rows('degree-path-readings');
  const sections = new Set(history.map(r=>r.course));
  const listings = rows('degree-path-courses').filter(c=>sections.has(c.course))
    .map(c=>({...c,school:paths.get(c.path).school}));
  for (const c of listings) {
    if (further.has(c.course)) continue;
    const course = add('history-'+c.course,'History',c,c.source,c.placement);
    course.historyPath = c.path;
  }
  for (const c of listings) {
    if (!further.has(c.course)) continue;
    const primary = match('history-'+further.get(c.course),c,c.source);
    if (instructor(c.instructor)!==primary.instructor) throw Error('Mismatched section '+c.course);
    courses.set('history-'+c.course,primary);
  }
  for (const r of history) reading(courses.get('history-'+r.course),r,r.source);

  const regions = indexed('arts-regions','course');
  for (const c of rows('arts-courses')) {
    if (c.kind==='program list') continue;
    const region = regions.get(c.id);
    const course = add('arts-'+c.id,'Liberal arts',{...c,school:c.institution},c.source,
      join(c.scope,region?.caption));
    course.subject = c.subject;
  }
  for (const r of rows('arts-readings')) {
    const course = courses.get('arts-'+r.course);
    if (!course) continue;
    const region = regions.get(r.course);
    const companion = region?.companion_locator && r.locator.startsWith(region.companion_locator+' ');
    reading(course,r,companion ? region.companion : course.source);
  }

  const linked = indexed('philosophy-linked');
  for (const c of rows('philosophy-courses')) {
    // Hosts of other schools' files, drafts, samples and master outlines do
    // not establish that the named school offered a class.
    if (c.kind!=='offering' && c.kind!=='undated') continue;
    add('philosophy-'+c.id,'Philosophy',c,c.url,join(
      c.kind==='undated' && 'Term unknown.',c.notes,
      c.version==='changed' && 'The source has changed since the first review.'));
  }
  for (const r of rows('philosophy-readings')) {
    const course = courses.get('philosophy-'+r.course);
    if (!course) continue;
    let url = course.source;
    if (r.course!==r.source) {
      const schedule = linked.get(r.source);
      if (schedule?.document!==r.course) throw Error('Mismatched reading schedule '+r.id);
      url = schedule.url;
    }
    const page = /^PDF p\. (\d+)/.exec(r.locator);
    reading(course,r,page ? url.split('#')[0]+'#page='+page[1] : url,r.id);
  }

  const overlap = new Map([['grinnell','history-g275fa21'],['mit-china','history-mit-152'],
    ['yale','arts-yale-310'],['reed','arts-reed-fall-2026'],['san-antonio','philosophy-fc327813d00e4ada6de9']]);
  for (const guide of rows('syllabi')) {
    // Washington's previously linked syllabus now shows only a catalog description.
    if (guide.kind==='proposal' || guide.id==='washington') continue;
    const c = {...guide,school:guide.institution,instructor:guide.teacher};
    const id = 'guide-'+c.id;
    const course = overlap.has(c.id) ? match(overlap.get(c.id),c,c.syllabus_url)
      : add(id,'Course guides',c,c.syllabus_url,'');
    courses.set(id,course);
    if (c.id==='reed') course.instructor = c.instructor;
    // The guide's question is editorial, never a transcription of the assignment.
    course.notes = [course.notes,guide.work].filter(Boolean).join(' ');
    if (!course.readings.length) course.readings.push({title:guide.readings,
      author:'',status:'Selected readings from the course guide',when:guide.locator,source:course.source});
  }

  const promptCourses = new Map();
  const shelf = indexed('courses');
  const works = indexed('works');
  for (const c of rows('prompt-courses')) {
    let course;
    if (c.collection==='guide') course = match('guide-'+c.id,c,c.context);
    // MIT assignment pages and their syllabi have different URLs. The
    // reviewed philosophy ID binds these to the same semester and class.
    else if (c.collection==='philosophy') course = match('philosophy-'+c.id,c);
    else if (c.collection==='shelf') {
      const record = shelf.get(c.id);
      if (!record?.source) throw Error('Missing syllabus '+c.id);
      course = add('prompt-'+c.id,'Assignments',record,record.source,record.coverage);
      match(course.id,c);
      for (const a of rows('assignments')) {
        if (a.course!==c.id) continue;
        const work = works.get(a.work);
        reading(course,{title:work.title,author:work.author,status:a.role,
          portion:a.scope,edition:a.edition,locator:a.locator},a.source,a.work);
      }
    } else if (c.id==='northwestern-hist250-w14') course = match('history-northwestern-250-2-w14',c,c.context);
    else course = add('prompt-'+c.id,'Assignments',c,c.context,'');
    if (course.instructor!==instructor(c.instructor)) throw Error('Mismatched instructor '+c.id);
    promptCourses.set(c.id,course);
    course.subject = c.discipline;
  }
  const calendar = indexed('prompt-schedule','prompt');
  const documents = indexed('prompt-documents');
  const extent = {criterion:'Grading criterion',item:'Question or subpart',excerpt:'Excerpt',
    objective:'Learning objective',description:'Description only',reference:'Textbook reference',
    instruction:'Directions'};
  for (const r of rows('prompts')) {
    const dates = calendar.get(r.id);
    const doc = documents.get(r.document);
    if (doc?.url!==r.source.split('#')[0]) throw Error('Mismatched handout '+r.id);
    const label = r.kind==='Study guide' ? 'Exam preparation' : extent[r.extent];
    // Keep the instructor's words separate from the subject and commentary.
    // Each record can be a single option or a credit rule within a larger task.
    const course = promptCourses.get(r.course);
    const question = {text:r.subject,option:'',excerpt:r.wording,source:r.source};
    if (r.work) {
      const work = related.get(course.id+'/'+r.work);
      if (!work) throw Error('Mismatched course reading '+r.id);
      question.basis = 'related';
      question.refs = [work];
    }
    course.assignments.push({
      id:'prompt-'+r.id,label:join(r.assignment,label),kind:r.kind,extent:r.extent,locator:r.locator,
      when:dates?.due || '',length:'',source:r.source,
      scheduleSource:dates?.schedule_source || '',deadlineSource:dates?.deadline_source || '',
      instructions:[r.note,dates && join(dates.scheduled,dates.reading_or_topic),
        doc.status==='HTTP 403' && 'Access was denied when the source was last checked.'].filter(Boolean).join(' '),
      questions:[question]
    });
  }
  return all;
}
