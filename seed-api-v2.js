// seed-api-v2.js
require('dotenv').config();
const axios = require('axios');
const { faker } = require('@faker-js/faker/locale/ar');

const CONFIG = {
  API_URL: (process.env.STRAPI_URL || 'http://localhost:1338') + '/api',
  API_TOKEN: process.env.STRAPI_API_TOKEN,
  TEACHERS_COUNT: 20,
  STUDENTS_PER_CLASS: 20,
  ATTENDANCE_DAYS: 30,
};

if (!CONFIG.API_TOKEN) {
  console.error('X لم يتم العثور على STRAPI_API_TOKEN في .env');
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${CONFIG.API_TOKEN}`,
  'Content-Type': 'application/json',
};

const stats = { success: 0, failed: 0, errors: [] };

async function createRecord(endpoint, data, silent = false) {
  try {
    const url = `${CONFIG.API_URL}/${endpoint}`;
    const response = await axios.post(url, { data }, { headers });
    stats.success++;
    return response.data.data;
  } catch (error) {
    stats.failed++;
    const errorMsg = error.response?.data?.error?.message || error.message;
    stats.errors.push({ endpoint, error: errorMsg });
    if (!silent) console.error(`   X ${endpoint}: ${errorMsg}`);
    return null;
  }
}

async function getExisting(endpoint) {
  try {
    const url = `${CONFIG.API_URL}/${endpoint}?pagination[pageSize]=100`;
    const response = await axios.get(url, { headers });
    return response.data.data || [];
  } catch (error) { return []; }
}

function progress(current, total, label) {
  const percent = Math.round((current / total) * 100);
  const bar = '#'.repeat(Math.floor(percent / 5)) + '.'.repeat(20 - Math.floor(percent / 5));
  process.stdout.write(`\r   ${label} [${bar}] ${percent}% (${current}/${total})`);
  if (current === total) process.stdout.write('\n');
}

const randomFrom = arr => arr[Math.floor(Math.random() * arr.length)];
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const formatDate = date => date.toISOString().split('T')[0];

const SYRIAN_CITIES = ['دمشق','حلب','حمص','حماة','اللاذقية','طرطوس','دير الزور','الرقة','إدلب','السويداء'];
const ARABIC_MALE = ['أحمد','محمد','يوسف','خالد','عمر','علي','حسن','حسين','إبراهيم','كريم','سامر','فارس','زياد','مروان','وسيم','رامي','باسل','طارق'];
const ARABIC_FEMALE = ['فاطمة','عائشة','مريم','ليلى','سارة','نور','هدى','ريم','رنا','دانا','ياسمين','زينب','خديجة','أمل','ملك','لينا','ديمة','روان','جنى','سلمى'];
const ARABIC_LAST = ['العلي','الحسن','الخطيب','النجار','الحلبي','الدمشقي','الشامي','الحمصي','الحوراني','العمر','الأحمد','المصري','اليوسف','الصالح','الحمود','الخالد','المحمد'];
const PROFESSIONS = ['مهندس','طبيب','معلم','محاسب','موظف','تاجر','صيدلي','محامي','مبرمج','ممرض'];
const SUBJECTS_LIST = ['اللغة العربية','الرياضيات','العلوم','اللغة الإنجليزية','اللغة الفرنسية','الاجتماعيات','التربية الإسلامية','التربية الفنية','التربية الرياضية','الحاسوب'];

const generateName = sex => {
  const first = sex === 'male' ? randomFrom(ARABIC_MALE) : randomFrom(ARABIC_FEMALE);
  return `${first} ${randomFrom(ARABIC_MALE)} ${randomFrom(ARABIC_LAST)}`;
};

const generateEmail = (prefix, i) => {
  const rand = Math.random().toString(36).substring(2, 8);
  return `${prefix}${i}.${rand}@school.com`;
};

const generatePhone = () => '09' + randomInt(10000000, 99999999).toString();

async function seedGrades() {
  console.log('\n[1/11] الدرجات...');
  const existing = await getExisting('grades');
  if (existing.length > 0) { console.log(`   موجود مسبقا (${existing.length})`); return existing; }
  const data = [
    { name:'A+',grade_point:5,mark_from:95,mark_upto:100,comment:'ممتاز'},
    { name:'A',grade_point:4.5,mark_from:90,mark_upto:94,comment:'جيد جداً'},
    { name:'B+',grade_point:4,mark_from:85,mark_upto:89,comment:'جيد جداً'},
    { name:'B',grade_point:3.5,mark_from:80,mark_upto:84,comment:'جيد'},
    { name:'C+',grade_point:3,mark_from:75,mark_upto:79,comment:'مقبول'},
    { name:'C',grade_point:2.5,mark_from:70,mark_upto:74,comment:'مقبول'},
    { name:'D',grade_point:2,mark_from:60,mark_upto:69,comment:'ضعيف'},
    { name:'F',grade_point:0,mark_from:0,mark_upto:59,comment:'راسب'},
  ];
  const results = [];
  for (let i=0;i<data.length;i++) {
    const res = await createRecord('grades', data[i], true);
    if (res) results.push({...res,...data[i]});
    progress(i+1, data.length, 'الدرجات');
  }
  return results;
}

async function seedTeachers() {
  console.log('\n[2/11] المعلمين...');
  const existing = await getExisting('teachers');
  if (existing.length >= CONFIG.TEACHERS_COUNT) { console.log(`   موجود (${existing.length})`); return existing; }
  const results = [];
  const toCreate = CONFIG.TEACHERS_COUNT - existing.length;
  for (let i=0;i<toCreate;i++) {
    const sex = randomFrom(['male','female']);
    const name = generateName(sex);
    const data = {
      name, birthday: formatDate(faker.date.between({from:'1975-01-01',to:'1995-12-31'})),
      sex, phone: generatePhone(),
      email: generateEmail('teacher', existing.length+i),
      password:'123456', address: randomFrom(SYRIAN_CITIES),
    };
    const res = await createRecord('teachers', data, true);
    if (res) results.push({...res,...data});
    progress(i+1, toCreate, 'المعلمين');
  }
  return [...existing, ...results];
}

async function seedAdmin() {
  console.log('\n[3/11] المدير...');
  const existing = await getExisting('school-admins');
  if (existing.length > 0) { console.log('   موجود'); return existing; }
  const res = await createRecord('school-admins', {
    name:'مدير النظام',
    email:`director.${Date.now()}@school.com`,
    password:'123456', level:1,
  }, true);
  return res ? [res] : [];
}

async function seedExams() {
  console.log('\n[4/11] الامتحانات...');
  const existing = await getExisting('exams');
  if (existing.length >= 4) { console.log(`   موجود (${existing.length})`); return existing; }
  const data = [
    {name:'امتحان نصف الفصل الأول',date:'2026-10-15',comment:'نصفي - الفصل 1'},
    {name:'امتحان نهاية الفصل الأول',date:'2026-12-20',comment:'نهائي - الفصل 1'},
    {name:'امتحان نصف الفصل الثاني',date:'2027-03-10',comment:'نصفي - الفصل 2'},
    {name:'امتحان نهاية الفصل الثاني',date:'2027-05-25',comment:'نهائي - الفصل 2'},
  ];
  const results = [];
  const toCreate = data.slice(existing.length);
  for (let i=0;i<toCreate.length;i++) {
    const res = await createRecord('exams', toCreate[i], true);
    if (res) results.push({...res,...toCreate[i]});
    progress(i+1, toCreate.length, 'الامتحانات');
  }
  return [...existing, ...results];
}

async function seedClassrooms(teachers, grades) {
  console.log('\n[5/11] الصفوف...');
  const existing = await getExisting('class-rooms');
  if (existing.length >= 9) { console.log(`   موجود (${existing.length})`); return existing; }
  const stages = [{a:'الأول',n:'1'},{a:'الثاني',n:'2'},{a:'الثالث',n:'3'}];
  const sections = ['أ','ب','ج'];
  const data = [];
  let t = 0;
  for (const st of stages) for (const sec of sections) {
    data.push({
      name:`الصف ${st.a} - ${sec}`, name_numeric:`${st.n}${sec}`,
      teacher: teachers[t%teachers.length]?.id ? {connect:[{id:teachers[t%teachers.length].id}]}:undefined,
      grade: grades[0]?.id ? {connect:[{id:grades[0].id}]}:undefined,
    });
    t++;
  }
  const results = [];
  const toCreate = data.slice(existing.length);
  for (let i=0;i<toCreate.length;i++) {
    const res = await createRecord('class-rooms', toCreate[i], true);
    if (res) results.push({...res, name: toCreate[i].name});
    progress(i+1, toCreate.length, 'الصفوف');
  }
  return [...existing, ...results];
}

async function seedSubjects(classrooms, teachers) {
  console.log('\n[6/11] المواد...');
  const existing = await getExisting('subjects');
  const expected = classrooms.length * SUBJECTS_LIST.length;
  if (existing.length >= expected) { console.log(`   موجود (${existing.length})`); return existing; }
  const results = [];
  let c = 0;
  const total = classrooms.length * SUBJECTS_LIST.length;
  for (const cr of classrooms) {
    for (const sn of SUBJECTS_LIST) {
      const t = randomFrom(teachers);
      const data = {
        name: sn,
        classroom: {connect:[{id: cr.id}]},
        teacher: t?.id ? {connect:[{id: t.id}]}:undefined,
      };
      const res = await createRecord('subjects', data, true);
      if (res) results.push({...res, name: sn, classroom_id: cr.id});
      c++;
      progress(c, total, 'المواد');
    }
  }
  return results;
}

async function seedStudents(classrooms) {
  console.log('\n[7/11] الطلاب...');
  const existing = await getExisting('students');
  const expected = classrooms.length * CONFIG.STUDENTS_PER_CLASS;
  if (existing.length >= expected) { console.log(`   موجود (${existing.length})`); return existing; }
  const results = [];
  let c = 0;
  const total = classrooms.length * CONFIG.STUDENTS_PER_CLASS;
  for (const cr of classrooms) {
    for (let i=1;i<=CONFIG.STUDENTS_PER_CLASS;i++) {
      const sex = randomFrom(['male','female']);
      const name = generateName(sex);
      const data = {
        name, birthday: formatDate(faker.date.between({from:'2010-01-01',to:'2016-12-31'})),
        sex, phone: generatePhone(),
        email: generateEmail('student', c),
        password:'123456', address: randomFrom(SYRIAN_CITIES),
        father_name: randomFrom(ARABIC_MALE), mother_name: randomFrom(ARABIC_FEMALE),
        classroom: {connect:[{id: cr.id}]},
        roll: String(i).padStart(2,'0'),
      };
      const res = await createRecord('students', data, true);
      if (res) results.push({...res, name, classroom_id: cr.id});
      c++;
      progress(c, total, 'الطلاب');
    }
  }
  return results;
}

async function seedParents(students) {
  console.log('\n[8/11] أولياء الأمور...');
  const existing = await getExisting('parents');
  if (existing.length >= students.length) { console.log(`   موجود (${existing.length})`); return; }
  for (let i=0;i<students.length;i++) {
    const s = students[i];
    await createRecord('parents', {
      name:`ولي أمر ${s.name}`,
      email: generateEmail('parent', i),
      password:'123456',
      student: {connect:[{id: s.id}]},
      relation_with_student: randomFrom(['أب','أم','أخ','عم']),
      phone: generatePhone(),
      address: randomFrom(SYRIAN_CITIES),
      profession: randomFrom(PROFESSIONS),
    }, true);
    progress(i+1, students.length, 'أولياء الأمور');
  }
}

async function seedMarks(students, subjects, exams) {
  console.log('\n[9/11] العلامات...');
  const existing = await getExisting('marks');
  if (existing.length > 100) { console.log(`   موجود (${existing.length})`); return; }
  const byClass = {};
  for (const s of subjects) {
    const cid = s.classroom_id || s.classroom?.id;
    if (!byClass[cid]) byClass[cid] = [];
    byClass[cid].push(s);
  }
  let c = 0;
  const total = students.length * SUBJECTS_LIST.length * exams.length;
  for (const st of students) {
    const subs = byClass[st.classroom_id] || [];
    for (const sub of subs) {
      for (const ex of exams) {
        const m = randomInt(50,100);
        await createRecord('marks', {
          mark_obtained: m, mark_total: 100,
          attendance: Math.random() > 0.1,
          comment: m>=90?'أداء ممتاز':m>=75?'أداء جيد':'يحتاج تحسين',
          student: {connect:[{id: st.id}]},
          subject: {connect:[{id: sub.id}]},
          classroom: {connect:[{id: st.classroom_id}]},
          exam: {connect:[{id: ex.id}]},
        }, true);
        c++;
        if (c%50===0 || c===total) progress(c, total, 'العلامات');
      }
    }
  }
  progress(total, total, 'العلامات');
}

async function seedAttendances(students) {
  console.log('\n[10/11] الحضور...');
  const existing = await getExisting('attendances');
  if (existing.length > 100) { console.log(`   موجود (${existing.length})`); return; }
  const today = new Date();
  let c = 0;
  const total = students.length * CONFIG.ATTENDANCE_DAYS;
  for (const st of students) {
    for (let d=0;d<CONFIG.ATTENDANCE_DAYS;d++) {
      const date = new Date(today);
      date.setDate(date.getDate()-d);
      if (date.getDay()===5) continue;
      await createRecord('attendances', {
        status: Math.random() > 0.15,
        date: formatDate(date),
        student: {connect:[{id: st.id}]},
      }, true);
      c++;
      if (c%100===0) progress(c, total, 'الحضور');
    }
  }
  progress(total, total, 'الحضور');
}

async function seedRoutines(classrooms, subjects) {
  console.log('\n[11/11] الجدول...');
  const existing = await getExisting('class-routines');
  if (existing.length > 20) { console.log(`   موجود (${existing.length})`); return; }
  const days = ['saturday','sunday','monday','tuesday','wednesday','thursday'];
  const slots = [
    {s:'08:00:00.000',e:'08:45:00.000'},
    {s:'08:55:00.000',e:'09:40:00.000'},
    {s:'09:50:00.000',e:'10:35:00.000'},
    {s:'10:45:00.000',e:'11:30:00.000'},
    {s:'11:40:00.000',e:'12:25:00.000'},
  ];
  const byClass = {};
  for (const s of subjects) {
    const cid = s.classroom_id || s.classroom?.id;
    if (!byClass[cid]) byClass[cid] = [];
    byClass[cid].push(s);
  }
  let c = 0;
  const total = classrooms.length * days.length * slots.length;
  for (const cr of classrooms) {
    const subs = byClass[cr.id] || [];
    if (subs.length===0) continue;
    for (const day of days) {
      for (let i=0;i<slots.length;i++) {
        await createRecord('class-routines', {
          day, time_start: slots[i].s, time_end: slots[i].e,
          classroom: {connect:[{id: cr.id}]},
          subject: {connect:[{id: subs[i%subs.length].id}]},
        }, true);
        c++;
        if (c%20===0 || c===total) progress(c, total, 'الجدول');
      }
    }
  }
  progress(total, total, 'الجدول');
}

async function main() {
  const start = Date.now();
  console.log('=== بدء تعبئة قاعدة البيانات (v2) ===');
  console.log(`الخادم: ${CONFIG.API_URL}`);
  try {
    const grades = await seedGrades();
    const teachers = await seedTeachers();
    await seedAdmin();
    const exams = await seedExams();
    const classrooms = await seedClassrooms(teachers, grades);
    const subjects = await seedSubjects(classrooms, teachers);
    const students = await seedStudents(classrooms);
    await seedParents(students);
    await seedMarks(students, subjects, exams);
    await seedAttendances(students);
    await seedRoutines(classrooms, subjects);
    const dur = ((Date.now()-start)/1000).toFixed(2);
    console.log('\n=== اكتملت ===');
    console.log(`ناجح: ${stats.success} | فاشل: ${stats.failed} | المدة: ${dur}s`);
    if (stats.failed>0) {
      console.log('آخر 5 أخطاء:');
      stats.errors.slice(-5).forEach((e,i)=>console.log(`  ${i+1}. [${e.endpoint}] ${e.error}`));
    }
  } catch (err) {
    console.error('خطأ فادح:', err.message);
    process.exit(1);
  }
}
main();