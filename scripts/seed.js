// scripts/seed.js
require('dotenv').config();
const { createStrapi } = require('@strapi/strapi');

async function seed() {
  console.log('🚀 جاري تحميل Strapi...\n');
  
  const strapi = await createStrapi().load();
  
  console.log('🌱 بدء ملء قاعدة البيانات بالبيانات التجريبية...\n');

  // دالة مساعدة للتحقق من وجود سجل مسبقاً
  const exists = async (uid, field, value) => {
    const count = await strapi.documents(uid).count({
      where: { [field]: value }
    });
    return count > 0;
  };

  try {
    // ============================================
    // 1. الدرجات (Grades)
    // ============================================
    console.log('📊 إنشاء الدرجات...');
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
      if (!(await exists('api::grade.grade', 'name', g.name))) {
        await strapi.documents('api::grade.grade').create({ data: g });
      }
    }
    console.log('✅ تم إنشاء الدرجات\n');

    // ============================================
    // 2. المعلمون (Teachers)
    // ============================================
    console.log('👨‍🏫 إنشاء المعلمين...');
    const teachersData = [
      { name: 'أحمد محمد العلي',  birthday: '1985-03-15', sex: 'male',   phone: '0912345678', email: 'ahmad@school.com',  password: '123456', address: 'دمشق - المزة' },
      { name: 'فاطمة حسن الخليل', birthday: '1988-07-22', sex: 'female', phone: '0923456789', email: 'fatima@school.com', password: '123456', address: 'حلب - الشهباء' },
      { name: 'خالد سعيد النجار', birthday: '1990-11-08', sex: 'male',   phone: '0934567890', email: 'khaled@school.com', password: '123456', address: 'حمص - الإنشاءات' },
      { name: 'نور إبراهيم الخطيب', birthday: '1992-05-30', sex: 'female', phone: '0945678901', email: 'nour@school.com', password: '123456', address: 'اللاذقية - الزهراء' },
      { name: 'عمر يوسف الحسن',   birthday: '1987-09-12', sex: 'male',   phone: '0956789012', email: 'omar@school.com',   password: '123456', address: 'طرطوس - الكورنيش' },
    ];
    for (const t of teachersData) {
      if (!(await exists('api::teacher.teacher', 'email', t.email))) {
        await strapi.documents('api::teacher.teacher').create({ data: t });
      }
    }
    console.log('✅ تم إنشاء المعلمين\n');

    // ============================================
    // 3. المدراء (School Admins)
    // ============================================
    console.log('👔 إنشاء المدراء...');
    const adminsData = [
      { name: 'مدير النظام', email: 'admin@school.com', password: '123456', level: 1 },
    ];
    for (const a of adminsData) {
      if (!(await exists('api::school-admin.school-admin', 'email', a.email))) {
        await strapi.documents('api::school-admin.school-admin').create({ data: a });
      }
    }
    console.log('✅ تم إنشاء المدراء\n');

    // ============================================
    // 4. الامتحانات (Exams)
    // ============================================
    console.log('📝 إنشاء الامتحانات...');
    const examsData = [
      { name: 'امتحان نصف الفصل الأول',  date: '2026-10-15', comment: 'امتحان نصفي' },
      { name: 'امتحان نهاية الفصل الأول', date: '2026-12-20', comment: 'امتحان نهائي' },
      { name: 'امتحان نصف الفصل الثاني',  date: '2027-03-15', comment: 'امتحان نصفي' },
      { name: 'امتحان نهاية الفصل الثاني', date: '2027-05-25', comment: 'امتحان نهائي' },
    ];
    for (const e of examsData) {
      if (!(await exists('api::exam.exam', 'name', e.name))) {
        await strapi.documents('api::exam.exam').create({ data: e });
      }
    }
    console.log('✅ تم إنشاء الامتحانات\n');

    // ============================================
    // 5. الصفوف (Class Rooms)
    // ============================================
    console.log('🏫 إنشاء الصفوف...');
    const grades = await strapi.documents('api::grade.grade').findMany();
    const teachers = await strapi.documents('api::teacher.teacher').findMany();
    
    const gradeA = grades.find(g => g.name === 'A+');
    const gradeB = grades.find(g => g.name === 'B');
    const gradeC = grades.find(g => g.name === 'C');

    const classroomsData = [
      { name: 'الصف الأول - أ',  name_numeric: '1A', teacher_id: teachers[0]?.id, grade_id: gradeA?.id },
      { name: 'الصف الأول - ب',  name_numeric: '1B', teacher_id: teachers[1]?.id, grade_id: gradeA?.id },
      { name: 'الصف الثاني - أ', name_numeric: '2A', teacher_id: teachers[2]?.id, grade_id: gradeB?.id },
      { name: 'الصف الثاني - ب', name_numeric: '2B', teacher_id: teachers[3]?.id, grade_id: gradeB?.id },
      { name: 'الصف الثالث - أ', name_numeric: '3A', teacher_id: teachers[4]?.id, grade_id: gradeC?.id },
    ];
    for (const c of classroomsData) {
      if (!(await exists('api::class-room.class-room', 'name', c.name))) {
        await strapi.documents('api::class-room.class-room').create({ 
          data: {
            name: c.name,
            name_numeric: c.name_numeric,
            teacher: c.teacher_id ? { connect: [{ id: c.teacher_id }] } : undefined,
            grade: c.grade_id ? { connect: [{ id: c.grade_id }] } : undefined,
          }
        });
      }
    }
    console.log('✅ تم إنشاء الصفوف\n');

    // ============================================
    // 6. الطلاب (Students)
    // ============================================
    console.log('👨‍🎓 إنشاء الطلاب...');
    const classrooms = await strapi.documents('api::class-room.class-room').findMany();
    const class1A = classrooms.find(c => c.name === 'الصف الأول - أ');
    const class1B = classrooms.find(c => c.name === 'الصف الأول - ب');
    const class2A = classrooms.find(c => c.name === 'الصف الثاني - أ');

    const studentsData = [
      { name: 'ليان أحمد الشمري',   birthday: '2015-05-10', sex: 'female', phone: '0911111111', email: 'layan@school.com',  password: '123456', address: 'دمشق', father_name: 'أحمد', mother_name: 'سارة', classroom_id: class1A?.id, roll: '01' },
      { name: 'يوسف محمد الخطيب',   birthday: '2015-08-22', sex: 'male',   phone: '0912222222', email: 'yousef@school.com', password: '123456', address: 'دمشق', father_name: 'محمد', mother_name: 'هدى', classroom_id: class1A?.id, roll: '02' },
      { name: 'نور الهدى علي',       birthday: '2015-03-15', sex: 'female', phone: '0913333333', email: 'noor@school.com',   password: '123456', address: 'حلب',  father_name: 'علي',  mother_name: 'فاطمة', classroom_id: class1A?.id, roll: '03' },
      { name: 'عمر خالد الحسن',     birthday: '2015-11-30', sex: 'male',   phone: '0914444444', email: 'omar.s@school.com', password: '123456', address: 'حمص',  father_name: 'خالد', mother_name: 'مريم', classroom_id: class1B?.id, roll: '01' },
      { name: 'جنى سامي النجار',    birthday: '2015-07-18', sex: 'female', phone: '0915555555', email: 'jana@school.com',   password: '123456', address: 'اللاذقية', father_name: 'سامي', mother_name: 'رنا', classroom_id: class1B?.id, roll: '02' },
      { name: 'آدم فارس العلي',      birthday: '2014-02-14', sex: 'male',   phone: '0916666666', email: 'adam@school.com',   password: '123456', address: 'طرطوس', father_name: 'فارس', mother_name: 'لينا', classroom_id: class2A?.id, roll: '01' },
      { name: 'مريم حسن الخليل',    birthday: '2014-09-05', sex: 'female', phone: '0917777777', email: 'mariam@school.com', password: '123456', address: 'حلب',  father_name: 'حسن',  mother_name: 'دانا', classroom_id: class2A?.id, roll: '02' },
      { name: 'زيد طارق الحسيني',   birthday: '2014-04-20', sex: 'male',   phone: '0918888888', email: 'zaid@school.com',   password: '123456', address: 'دمشق', father_name: 'طارق', mother_name: 'رانيا', classroom_id: class2A?.id, roll: '03' },
    ];
    for (const s of studentsData) {
      if (!(await exists('api::student.student', 'email', s.email))) {
        await strapi.documents('api::student.student').create({
          data: {
            name: s.name,
            birthday: s.birthday,
            sex: s.sex,
            phone: s.phone,
            email: s.email,
            password: s.password,
            address: s.address,
            father_name: s.father_name,
            mother_name: s.mother_name,
            roll: s.roll,
            classroom: s.classroom_id ? { connect: [{ id: s.classroom_id }] } : undefined,
          }
        });
      }
    }
    console.log('✅ تم إنشاء الطلاب\n');

    // ============================================
    // 7. أولياء الأمور (Parents)
    // ============================================
    console.log('👪 إنشاء أولياء الأمور...');
    const students = await strapi.documents('api::student.student').findMany();
    const parentsData = students.slice(0, 5).map((s, i) => ({
      name: s.father_name + ' ' + s.name.split(' ').slice(-1)[0],
      email: `parent${i+1}@school.com`,
      password: '123456',
      student_id: s.id,
      relation_with_student: 'أب',
      phone: s.phone,
      address: s.address,
      profession: ['مهندس', 'طبيب', 'معلم', 'محامي', 'تاجر'][i % 5],
    }));
    for (const p of parentsData) {
      if (!(await exists('api::parent.parent', 'email', p.email))) {
        await strapi.documents('api::parent.parent').create({
          data: {
            name: p.name,
            email: p.email,
            password: p.password,
            relation_with_student: p.relation_with_student,
            phone: p.phone,
            address: p.address,
            profession: p.profession,
            student: { connect: [{ id: p.student_id }] },
          }
        });
      }
    }
    console.log('✅ تم إنشاء أولياء الأمور\n');

    // ============================================
    // 8. المواد (Subjects)
    // ============================================
    console.log('📚 إنشاء المواد...');
    const subjectsData = [
      { name: 'اللغة العربية', classroom_id: class1A?.id, teacher_id: teachers[0]?.id },
      { name: 'الرياضيات',     classroom_id: class1A?.id, teacher_id: teachers[1]?.id },
      { name: 'العلوم',        classroom_id: class1A?.id, teacher_id: teachers[2]?.id },
      { name: 'اللغة الإنجليزية', classroom_id: class1A?.id, teacher_id: teachers[3]?.id },
      { name: 'التربية الإسلامية', classroom_id: class1A?.id, teacher_id: teachers[4]?.id },
      { name: 'اللغة العربية', classroom_id: class1B?.id, teacher_id: teachers[0]?.id },
      { name: 'الرياضيات',     classroom_id: class1B?.id, teacher_id: teachers[2]?.id },
      { name: 'اللغة العربية', classroom_id: class2A?.id, teacher_id: teachers[1]?.id },
      { name: 'الرياضيات',     classroom_id: class2A?.id, teacher_id: teachers[3]?.id },
    ];
    for (const sub of subjectsData) {
      const existsSub = await strapi.documents('api::subject.subject').count({
        where: { name: sub.name, classroom: { id: sub.classroom_id } }
      });
      if (existsSub === 0) {
        await strapi.documents('api::subject.subject').create({
          data: {
            name: sub.name,
            classroom: sub.classroom_id ? { connect: [{ id: sub.classroom_id }] } : undefined,
            teacher: sub.teacher_id ? { connect: [{ id: sub.teacher_id }] } : undefined,
          }
        });
      }
    }
    console.log('✅ تم إنشاء المواد\n');

    // ============================================
    // 9. العلامات (Marks)
    // ============================================
    console.log('📊 إنشاء العلامات...');
    const exams = await strapi.documents('api::exam.exam').findMany();
    const subjects = await strapi.documents('api::subject.subject').findMany();
    const exam1 = exams[0];
    
    const class1ASubjects = subjects.filter(s => s.classroom?.id === class1A?.id);
    const class1AStudents = students.filter(s => s.classroom?.id === class1A?.id);
    
    for (const student of class1AStudents) {
      for (const subject of class1ASubjects) {
        const existsMark = await strapi.documents('api::mark.mark').count({
          where: { student: { id: student.id }, subject: { id: subject.id }, exam: { id: exam1.id } }
        });
        if (existsMark === 0) {
          const markObtained = Math.floor(Math.random() * 40) + 60;
          await strapi.documents('api::mark.mark').create({
            data: {
              mark_obtained: markObtained,
              mark_total: 100,
              attendance: true,
              comment: markObtained >= 90 ? 'أداء ممتاز' : markObtained >= 75 ? 'أداء جيد' : 'يحتاج تحسين',
              student: { connect: [{ id: student.id }] },
              subject: { connect: [{ id: subject.id }] },
              classroom: { connect: [{ id: class1A?.id }] },
              exam: { connect: [{ id: exam1.id }] },
            }
          });
        }
      }
    }
    console.log('✅ تم إنشاء العلامات\n');

    // ============================================
    // 10. سجلات الحضور (Attendance)
    // ============================================
    console.log('✅ إنشاء سجلات الحضور...');
    const today = new Date().toISOString().split('T')[0];
    for (const student of class1AStudents) {
      const existsAtt = await strapi.documents('api::attendance.attendance').count({
        where: { student: { id: student.id }, date: today }
      });
      if (existsAtt === 0) {
        await strapi.documents('api::attendance.attendance').create({
          data: {
            status: Math.random() > 0.1,
            date: today,
            student: { connect: [{ id: student.id }] },
          }
        });
      }
    }
    console.log('✅ تم إنشاء سجلات الحضور\n');

    // ============================================
    // 11. الجدول الدراسي (Class Routine)
    // ============================================
    console.log('📅 إنشاء الجدول الدراسي...');
    const days = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday'];
    const times = [
      { start: '08:00:00', end: '08:45:00' },
      { start: '08:55:00', end: '09:40:00' },
      { start: '09:50:00', end: '10:35:00' },
      { start: '10:55:00', end: '11:40:00' },
      { start: '11:50:00', end: '12:35:00' },
    ];
    
    for (let d = 0; d < days.length; d++) {
      for (let t = 0; t < Math.min(3, class1ASubjects.length); t++) {
        const subject = class1ASubjects[t];
        const existsRoutine = await strapi.documents('api::class-routine.class-routine').count({
          where: { classroom: { id: class1A?.id }, subject: { id: subject.id }, day: days[d], time_start: times[d].start }
        });
        if (existsRoutine === 0) {
          await strapi.documents('api::class-routine.class-routine').create({
            data: {
              day: days[d],
              time_start: times[d].start,
              time_end: times[d].end,
              classroom: { connect: [{ id: class1A?.id }] },
              subject: { connect: [{ id: subject.id }] },
            }
          });
        }
      }
    }
    console.log('✅ تم إنشاء الجدول الدراسي\n');

    console.log('🎉 تم ملء قاعدة البيانات بنجاح!');
    console.log('👉 افتح: http://localhost:1337/admin');
    
    await strapi.destroy();
  } catch (error) {
    console.error('❌ حدث خطأ:', error);
    await strapi.destroy();
    process.exit(1);
  }
}

seed();