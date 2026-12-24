// seed-api.js
const axios = require('axios');

// ⚠️ استبدل هذا بالمفتاح الحقيقي الذي نسخته من Strapi
const API_TOKEN = 'f12c27ebfbbee392e9363c64c5c16f2fa46e0d8991bb8ed68d24d23700af54aca921af67fff9f33ed0bf92f9ca01bbd71020511c3cd23020875f084834cf59bafb584234d414c47b1b6c83d083617d38bed5a0841f06ab5cdb3ceae019ef749ad4cb31f78d0d20a1dd515662cc33dc1d844ec4578649a45fa2e3f8f065630533'; 
const API_URL = 'http://localhost:1338/api';

const headers = {
  Authorization: `Bearer ${API_TOKEN}`,
  'Content-Type': 'application/json'
};

async function createRecord(endpoint, data) {
  try {
    const url = `${API_URL}/${endpoint}`;
    console.log(`   🔄 جاري الإرسال إلى: ${url}`);
    const response = await axios.post(url, { data }, { headers });
    return response.data.data;
  } catch (error) {
    console.error(`\n   ❌ فشل في: ${endpoint}`);
    console.error(`   🔴 حالة HTTP:`, error.response?.status);
    console.error(`   🔴 الاستجابة كاملة:`, JSON.stringify(error.response?.data, null, 2));
    console.error(`   🔴 الرسالة العامة:`, error.message);
    return null;
  }
}

async function seed() {
  console.log('🌱 بدء ملء قاعدة البيانات تلقائياً...\n');

  // 1. الدرجات (Grade)
  console.log('📊 1/11 إنشاء الدرجات...');
  const grades = [];
  const gradesData = [
    { name: 'A+', grade_point: 5.00, mark_from: 95, mark_upto: 100, comment: 'ممتاز' },
    { name: 'A',  grade_point: 4.50, mark_from: 90, mark_upto: 94,  comment: 'جيد جداً' },
    { name: 'B+', grade_point: 4.00, mark_from: 85, mark_upto: 89,  comment: 'جيد جداً' },
    { name: 'B',  grade_point: 3.50, mark_from: 80, mark_upto: 84,  comment: 'جيد' },
    { name: 'C+', grade_point: 3.00, mark_from: 75, mark_upto: 79,  comment: 'مقبول' },
    { name: 'C',  grade_point: 2.50, mark_from: 70, mark_upto: 74,  comment: 'مقبول' },
    { name: 'D',  grade_point: 2.00, mark_from: 60, mark_upto: 69,  comment: 'ضعيف' },
    { name: 'F',  grade_point: 0.00, mark_from: 0,  mark_upto: 59,  comment: 'راسب' },
  ];
  for (const g of gradesData) {
    const res = await createRecord('grades', g);
    if (res) grades.push({ ...g, id: res.id });
  }

  // 2. المعلمون (Teacher)
  console.log('\n👨‍🏫 2/11 إنشاء المعلمين...');
  const teachers = [];
  const teachersData = [
    { name: 'أحمد محمد العلي', birthday: '1985-03-15', sex: 'male', phone: '0912345678', email: 'ahmad@school.com', password: '123456', address: 'دمشق - المزة' },
    { name: 'فاطمة حسن الخليل', birthday: '1988-07-22', sex: 'female', phone: '0923456789', email: 'fatima@school.com', password: '123456', address: 'حلب - الشهباء' },
    { name: 'خالد سعيد النجار', birthday: '1990-11-08', sex: 'male', phone: '0934567890', email: 'khaled@school.com', password: '123456', address: 'حمص' },
    { name: 'نور إبراهيم الخطيب', birthday: '1992-05-30', sex: 'female', phone: '0945678901', email: 'nour@school.com', password: '123456', address: 'اللاذقية' },
    { name: 'عمر يوسف الحسن', birthday: '1987-09-12', sex: 'male', phone: '0956789012', email: 'omar@school.com', password: '123456', address: 'طرطوس' },
  ];
  for (const t of teachersData) {
    const res = await createRecord('teachers', t);
    if (res) teachers.push({ ...t, id: res.id });
  }

  // 3. المدراء (School Admin) - التصحيح هنا: school-admins وليس admins
  console.log('\n👔 3/11 إنشاء المدراء...');
  await createRecord('school-admins', { name: 'مدير النظام', email: 'director@school.com', password: '123456', level: 1 });

  // 4. الامتحانات (Exam)
  console.log('\n📝 4/11 إنشاء الامتحانات...');
  const exams = [];
  const examsData = [
    { name: 'امتحان نصف الفصل الأول', date: '2026-10-15', comment: 'امتحان نصفي' },
    { name: 'امتحان نهاية الفصل الأول', date: '2026-12-20', comment: 'امتحان نهائي' },
  ];
  for (const e of examsData) {
    const res = await createRecord('exams', e);
    if (res) exams.push({ ...e, id: res.id });
  }

  // 5. الصفوف (Class Room)
  console.log('\n🏫 5/11 إنشاء الصفوف...');
  const classrooms = [];
  const classroomsData = [
    { name: 'الصف الأول - أ', name_numeric: '1A', teacher: teachers[0]?.id ? { connect: [{ id: teachers[0].id }] } : undefined, grade: grades.find(g => g.name === 'A+')?.id ? { connect: [{ id: grades.find(g => g.name === 'A+').id }] } : undefined },
    { name: 'الصف الأول - ب', name_numeric: '1B', teacher: teachers[1]?.id ? { connect: [{ id: teachers[1].id }] } : undefined, grade: grades.find(g => g.name === 'A+')?.id ? { connect: [{ id: grades.find(g => g.name === 'A+').id }] } : undefined },
    { name: 'الصف الثاني - أ', name_numeric: '2A', teacher: teachers[2]?.id ? { connect: [{ id: teachers[2].id }] } : undefined, grade: grades.find(g => g.name === 'B')?.id ? { connect: [{ id: grades.find(g => g.name === 'B').id }] } : undefined },
  ];
  for (const c of classroomsData) {
    const res = await createRecord('class-rooms', c);
    if (res) classrooms.push({ name: c.name, id: res.id });
  }

  // 6. الطلاب (Student)
  console.log('\n👨‍🎓 6/11 إنشاء الطلاب...');
  const students = [];
  const studentsData = [
    { name: 'ليان أحمد الشمري', birthday: '2015-05-10', sex: 'female', phone: '0911111111', email: 'layan@school.com', password: '123456', address: 'دمشق', father_name: 'أحمد', mother_name: 'سارة', classroom: classrooms[0]?.id ? { connect: [{ id: classrooms[0].id }] } : undefined, roll: '01' },
    { name: 'يوسف محمد الخطيب', birthday: '2015-08-22', sex: 'male', phone: '0912222222', email: 'yousef@school.com', password: '123456', address: 'دمشق', father_name: 'محمد', mother_name: 'هدى', classroom: classrooms[0]?.id ? { connect: [{ id: classrooms[0].id }] } : undefined, roll: '02' },
    { name: 'نور الهدى علي', birthday: '2015-03-15', sex: 'female', phone: '0913333333', email: 'noor@school.com', password: '123456', address: 'حلب', father_name: 'علي', mother_name: 'فاطمة', classroom: classrooms[0]?.id ? { connect: [{ id: classrooms[0].id }] } : undefined, roll: '03' },
    { name: 'عمر خالد الحسن', birthday: '2015-11-30', sex: 'male', phone: '0914444444', email: 'omar.s@school.com', password: '123456', address: 'حمص', father_name: 'خالد', mother_name: 'مريم', classroom: classrooms[1]?.id ? { connect: [{ id: classrooms[1].id }] } : undefined, roll: '01' },
    { name: 'آدم فارس العلي', birthday: '2014-02-14', sex: 'male', phone: '0916666666', email: 'adam@school.com', password: '123456', address: 'طرطوس', father_name: 'فارس', mother_name: 'لينا', classroom: classrooms[2]?.id ? { connect: [{ id: classrooms[2].id }] } : undefined, roll: '01' },
  ];
  for (const s of studentsData) {
    const res = await createRecord('students', s);
    if (res) students.push({ name: s.name, id: res.id, classroom_id: classrooms[0]?.id }); // حفظ المرجع للخطوات التالية
  }

  // 7. أولياء الأمور (Parent)
  console.log('\n👪 7/11 إنشاء أولياء الأمور...');
  for (let i = 0; i < Math.min(3, students.length); i++) {
    const s = students[i];
    await createRecord('parents', {
      name: 'ولي أمر ' + s.name,
      email: `parent${i+1}@school.com`,
      password: '123456',
      student: { connect: [{ id: s.id }] },
      relation_with_student: 'أب',
      phone: '0999999999',
      address: 'دمشق',
      profession: ['مهندس', 'طبيب', 'معلم'][i]
    });
  }

  // 8. المواد (Subject)
  console.log('\n📚 8/11 إنشاء المواد...');
  const subjects = [];
  // ملاحظة: سننشئ مواد للصف الأول-أ فقط للتبسيط
  const class1A = classrooms.find(c => c.name === 'الصف الأول - أ');
  const subjectsData = [
    { name: 'اللغة العربية', classroom: class1A?.id ? { connect: [{ id: class1A.id }] } : undefined, teacher: teachers[0]?.id ? { connect: [{ id: teachers[0].id }] } : undefined },
    { name: 'الرياضيات', classroom: class1A?.id ? { connect: [{ id: class1A.id }] } : undefined, teacher: teachers[1]?.id ? { connect: [{ id: teachers[1].id }] } : undefined },
    { name: 'العلوم', classroom: class1A?.id ? { connect: [{ id: class1A.id }] } : undefined, teacher: teachers[2]?.id ? { connect: [{ id: teachers[2].id }] } : undefined },
  ];
  for (const sub of subjectsData) {
    const res = await createRecord('subjects', sub);
    if (res) subjects.push({ name: sub.name, id: res.id });
  }

  // 9. العلامات (Mark)
  console.log('\n📊 9/11 إنشاء العلامات...');
  const class1AStudents = students.filter(s => s.classroom_id === class1A?.id);
  for (const student of class1AStudents) {
    for (const subject of subjects) {
      const markObtained = Math.floor(Math.random() * 40) + 60;
      await createRecord('marks', {
        mark_obtained: markObtained,
        mark_total: 100,
        attendance: true,
        comment: markObtained >= 90 ? 'أداء ممتاز' : 'أداء جيد',
        student: { connect: [{ id: student.id }] },
        subject: { connect: [{ id: subject.id }] },
        classroom: { connect: [{ id: class1A.id }] },
        exam: { connect: [{ id: exams[0].id }] }
      });
    }
  }

  // 10. الحضور (Attendance)
  console.log('\n✅ 10/11 إنشاء سجلات الحضور...');
  const today = new Date().toISOString().split('T')[0];
  for (const student of class1AStudents) {
    await createRecord('attendances', {
      status: true,
      date: today,
      student: { connect: [{ id: student.id }] }
    });
  }

  // 11. الجدول الدراسي (Class Routine)
  console.log('\n📅 11/11 إنشاء الجدول الدراسي...');
  const days = ['saturday', 'sunday', 'monday'];
  const times = [{ start: '08:00:00', end: '08:45:00' }, { start: '08:55:00', end: '09:40:00' }, { start: '09:50:00', end: '10:35:00' }];
  for (let d = 0; d < days.length; d++) {
    if (subjects[d]) {
      await createRecord('class-routines', {
        day: days[d],
        time_start: times[d].start,
        time_end: times[d].end,
        classroom: { connect: [{ id: class1A.id }] },
        subject: { connect: [{ id: subjects[d].id }] }
      });
    }
  }

  console.log('\n🎉 تم ملء قاعدة البيانات بنجاح وبشكل كامل!');
  console.log('👉 افتح لوحة التحكم: http://localhost:1338/admin');
}

seed().catch(err => {
  console.error('❌ فشل عملية التعبئة:', err.message);
  process.exit(1);
});