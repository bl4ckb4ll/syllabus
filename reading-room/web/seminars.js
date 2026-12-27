'use strict';

// The source tables describe offerings. Choice groups belong to an assignment,
// and a reading that appeared that week need not be mentioned in the paper.
const seminarTables = ['essay-courses','essay-readings','essay-assignments','essay-questions','first-questions'];
const courseTables = ['arts-courses','arts-readings','arts-regions','philosophy-courses','philosophy-readings',
  'philosophy-linked','prompt-courses','prompts','prompt-documents','prompt-schedule','syllabi',
  'degree-paths','degree-path-courses','degree-path-readings','prompt-pairs','courses','works','assignments'];

const basisNames = {
  prompt:'Named in the directions', 'book choice':'Book choices', 'week choice':'Examples from eligible weeks',
  group:'Assigned by group', schedule:'Also on the schedule. The question doesn’t require this particular reading.',
  related:'Related reading in this class', open:''
};

function seminarIndex(rows) {
  const courses = new Map(), questions = new Map(), readings = new Map(), assignments = new Map();
  function put(map,id,value) {
    if (!/^[a-z0-9-]+$/i.test(id) || map.has(id)) throw Error('Invalid or repeated key '+id);
    map.set(id,value);
  }
  function inCourse(map,id,c) {
    const record = map.get(id);
    if (!record || record.course !== c || !c) throw Error('Wrong course for '+id);
    return record;
  }
  for (const r of rows('essay-courses')) {
    put(courses,r.course,{id:r.course,school:r.college,code:r.code,title:r.title,term:r.term,
      instructor:r.instructor_or_team,source:r.syllabus,schedule:r.schedule,context:r.additional_context,
      notes:r.notes,collection:'Writing',readings:[],assignments:[]});
  }
  for (const r of rows('essay-readings')) {
    const course = courses.get(r.course);
    const reading = {title:r.work_and_extent,author:r.author_or_editor,when:r.meeting_or_locator,
      status:'',source:r.schedule};
    put(readings,r.reading,{course,reading});
    course.readings.push(reading);
  }
  for (const r of rows('essay-assignments')) {
    const course = courses.get(r.course);
    const assignment = {id:r.assignment,label:r.label,when:r.deadline_or_meeting,length:r.length,
      source:r.source,locator:r.locator,instructions:r.instructions,questions:[]};
    put(assignments,r.assignment,{course,assignment});
    course.assignments.push(assignment);
  }
  for (const r of rows('essay-questions')) {
    const course = courses.get(r.course);
    const {assignment} = inCourse(assignments,r.assignment,course);
    if (!Object.hasOwn(basisNames,r.reading_basis)) throw Error('Unknown connection to reading '+r.id);
    const refs = r.reading_links ? r.reading_links.split('|').map(key=>inCourse(readings,key,course).reading) : [];
    const question = {id:r.id,text:r.task_paraphrase,option:r.option,excerpt:r.short_excerpt,source:r.source,
      basis:r.reading_basis,refs};
    assignment.questions.push(question);
    put(questions,r.id,{course,assignment,question});
  }
  const starters = rows('first-questions').map(r=>{
    const entry = questions.get(r.id);
    if (!entry || entry.course.starter) throw Error('Missing question or repeated class '+r.id);
    entry.course.starter = r;
    return {...r,...entry};
  });
  if (starters.length !== courses.size) throw Error('Each featured class needs one starting question');
  return {courses,questions,starters};
}

function addCourseLists(index,rows) {
  // Reed's calendars have one line per meeting. Keep them separate from the
  // short bibliographies linked to the writing, without duplicating the course.
  const sameTerm = new Map([['arts-reed-fall-2025','reed-hum-2025'],['arts-reed-fall-2026','reed-hum-2026']]);
  const sameTask = new Map([['reed-uruk','one-1'],['reed-eyesight','two-6'],
    ['reed-invasions','three-5'],['reed-sculpture','four-3']]);
  for (const c of additionalCourses(rows)) {
    const course = index.courses.get(sameTerm.get(c.id)) || c;
    if (c !== course) {
      if (c.source !== course.source || c.term !== course.term) throw Error('Recheck the Reed term');
      course.calendar = c.readings;
    } else {
      if (index.courses.has(c.id)) throw Error('Repeated course '+c.id);
      index.courses.set(c.id,c);
    }
    for (const a of c.assignments) {
      for (const q of a.questions) {
        const id = a.id;
        if (index.questions.has(id)) throw Error('Repeated passage '+id);
        q.id = id;
        const match = sameTask.get(id.slice('prompt-'.length));
        if (match) {
          const selected = index.questions.get('reed-hum-2026-'+match);
          if (selected.course !== course || selected.question.source !== q.source) throw Error('Recheck '+id);
          selected.question.passage = q;
          index.questions.set(id,selected);
        } else index.questions.set(id,{course,assignment:a,question:q});
      }
    }
  }
  index.pairs = rows('prompt-pairs').map(p=>({...p,left:'prompt-'+p.left,right:'prompt-'+p.right}));
  index.pairs.unshift({left:'reed-hum-2025-one-1',right:'reed-hum-2026-one-1',label:'Same book, different paper',
    question:'Reed assigned the same hundred pages of Gilgamesh in two different years. Could you use the same notes for both papers?'});
  return index;
}
