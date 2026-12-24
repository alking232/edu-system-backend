// seed-images.js
require('dotenv').config();
const axios = require('axios');
const FormData = require('form-data');

const CONFIG = {
  API_URL: (process.env.STRAPI_URL || 'http://localhost:1338') + '/api',
  UPLOAD_URL: (process.env.STRAPI_URL || 'http://localhost:1338') + '/api/upload',
  API_TOKEN: process.env.STRAPI_API_TOKEN,
};

if (!CONFIG.API_TOKEN) {
  console.error('❌ لم يتم العثور على STRAPI_API_TOKEN في .env');
  process.exit(1);
}

const headers = {
  Authorization: `Bearer ${CONFIG.API_TOKEN}`,
};

// إحصائيات
const stats = { uploaded: 0, linked: 0, failed: 0, skipped: 0 };

// ==================================================
// 🎨 ألوان مخصصة لكل مادة (لون رئيسي + لون النص)
// ==================================================
const SUBJECT_STYLES = {
  'اللغة العربية': {
    bg: '1e3a8a',      // أزرق ملكي غامق
    text: 'ffffff',    // أبيض
    label: 'Arabic Language',
  },
  'الرياضيات': {
    bg: 'dc2626',      // أحمر قرمزي
    text: 'ffffff',
    label: 'Mathematics',
  },
  'العلوم': {
    bg: '059669',      // أخضر زمردي
    text: 'ffffff',
    label: 'Science',
  },
  'اللغة الإنجليزية': {
    bg: '7c3aed',      // بنفسجي ملكي
    text: 'ffffff',
    label: 'English Language',
  },
  'اللغة الفرنسية': {
    bg: '0ea5e9',      // أزرق سماوي
    text: 'ffffff',
    label: 'French Language',
  },
  'الاجتماعيات': {
    bg: 'ea580c',      // برتقالي غامق
    text: 'ffffff',
    label: 'Social Studies',
  },
  'التربية الإسلامية': {
    bg: '047857',      // أخضر داكن (لون إسلامي تقليدي)
    text: 'ffffff',
    label: 'Islamic Studies',
  },
  'التربية الفنية': {
    bg: 'db2777',      // وردي فوشيا
    text: 'ffffff',
    label: 'Art Education',
  },
  'التربية الرياضية': {
    bg: 'f59e0b',      // أصفر ذهبي
    text: 'ffffff',
    label: 'Physical Education',
  },
  'الحاسوب': {
    bg: '1f2937',      // رمادي داكن جدًا (تقني)
    text: '10b981',    // أخضر نيون (كأنه شاشة كود)
    label: 'Computer Science',
  },
};

// ==================================================
// 🏫 ألوان للصفوف (متدرجة)
// ==================================================
const CLASSROOM_STYLES = {
  'الصف الأول - أ': { bg: '3b82f6', text: 'ffffff', label: 'Class 1-A' },
  'الصف الأول - ب': { bg: '2563eb', text: 'ffffff', label: 'Class 1-B' },
  'الصف الأول - ج': { bg: '1d4ed8', text: 'ffffff', label: 'Class 1-C' },
  'الصف الثاني - أ': { bg: '10b981', text: 'ffffff', label: 'Class 2-A' },
  'الصف الثاني - ب': { bg: '059669', text: 'ffffff', label: 'Class 2-B' },
  'الصف الثاني - ج': { bg: '047857', text: 'ffffff', label: 'Class 2-C' },
  'الصف الثالث - أ': { bg: 'f59e0b', text: 'ffffff', label: 'Class 3-A' },
  'الصف الثالث - ب': { bg: 'd97706', text: 'ffffff', label: 'Class 3-B' },
  'الصف الثالث - ج': { bg: 'b45309', text: 'ffffff', label: 'Class 3-C' },
};

// ألوان احتياطية للحالات غير المعرّفة
const DEFAULT_COLORS = [
  '3498db', 'e74c3c', '2ecc71', 'f39c12', '9b59b6',
  '1abc9c', 'e67e22', '34495e', '16a085', 'c0392b',
];

// ==================================================
// 🖼️ تحميل صورة من الإنترنت
// ==================================================
async function downloadImage(url) {
  try {
    const response = await axios.get(url, { 
      responseType: 'arraybuffer',
      timeout: 20000,
    });
    return Buffer.from(response.data);
  } catch (err) {
    return null;
  }
}

// ==================================================
// 📤 رفع صورة إلى Strapi
// ==================================================
async function uploadImage(buffer, filename, mimeType = 'image/png') {
  try {
    const form = new FormData();
    form.append('files', buffer, {
      filename: filename,
      contentType: mimeType,
    });

    const response = await axios.post(CONFIG.UPLOAD_URL, form, {
      headers: {
        ...headers,
        ...form.getHeaders(),
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
    });

    stats.uploaded++;
    return response.data[0];
  } catch (err) {
    stats.failed++;
    const errMsg = err.response?.data?.error?.message || err.message;
    console.error(`\n   ❌ فشل رفع ${filename}: ${errMsg}`);
    return null;
  }
}

// ==================================================
// 🔗 ربط الصورة بسجل موجود
// ==================================================
async function linkImage(endpoint, documentId, fieldName, fileId) {
  try {
    const url = `${CONFIG.API_URL}/${endpoint}/${documentId}`;
    await axios.put(url, {
      data: {
        [fieldName]: fileId,
      }
    }, { 
      headers: { 
        ...headers, 
        'Content-Type': 'application/json' 
      } 
    });
    
    stats.linked++;
    return true;
  } catch (err) {
    const errMsg = err.response?.data?.error?.message || err.message;
    console.error(`\n   ❌ فشل ربط ${endpoint}/${documentId}: ${errMsg}`);
    return false;
  }
}

// ==================================================
// 📥 جلب كل السجلات (مع التصفح)
// ==================================================
async function getAllRecords(endpoint) {
  const allRecords = [];
  let page = 1;
  const pageSize = 100;

  while (true) {
    try {
      const url = `${CONFIG.API_URL}/${endpoint}?pagination[page]=${page}&pagination[pageSize]=${pageSize}&populate=*`;
      const response = await axios.get(url, { headers });
      const data = response.data.data || [];
      
      if (data.length === 0) break;
      
      allRecords.push(...data);
      
      const totalPages = response.data.meta?.pagination?.pageCount || 1;
      if (page >= totalPages) break;
      
      page++;
    } catch (err) {
        console.error(`\n❌ فشل جلب ${endpoint}:`);
        console.error(`   الحالة: ${err.response?.status}`);
        console.error(`   الرسالة: ${err.response?.data?.error?.message || err.message}`);
        console.error(`   التفاصيل:`, JSON.stringify(err.response?.data, null, 2));
        break;
      }
  }

  return allRecords;
}

// ==================================================
// 📊 شريط التقدم
// ==================================================
function progress(current, total, label) {
  const percent = Math.round((current / total) * 100);
  const bar = '█'.repeat(Math.floor(percent / 5)) + '░'.repeat(20 - Math.floor(percent / 5));
  process.stdout.write(`\r   ${label} [${bar}] ${percent}% (${current}/${total})`);
  if (current === total) process.stdout.write('\n');
}

// ==================================================
// 🎨 توليد رابط الصورة الملونة
// ==================================================
function generateStyledImageUrl(style, id, width = 600, height = 400) {
  const bg = style?.bg || DEFAULT_COLORS[id % DEFAULT_COLORS.length];
  const text = style?.text || 'ffffff';
  const label = style?.label || 'No Label';
  const encodedText = encodeURIComponent(label);
  return `https://dummyimage.com/${width}x${height}/${bg}/${text}.png&text=${encodedText}`;
}

// ==================================================
// 👨 صورة شخص من randomuser.me
// ==================================================
function generatePersonImageUrl(sex, index) {
  const gender = sex === 'female' ? 'women' : 'men';
  const imageIndex = (index % 99) + 1;
  return `https://randomuser.me/api/portraits/${gender}/${imageIndex}.jpg`;
}

// ==================================================
// 👨‍🏫 [1/5] إضافة صور للمعلمين
// ==================================================
async function addTeacherImages() {
  console.log('\n👨‍🏫 [1/5] إضافة صور المعلمين...');
  const teachers = await getAllRecords('teachers');
  
  if (teachers.length === 0) {
    console.log('   ⚠️ لا يوجد معلمون');
    return;
  }

  for (let i = 0; i < teachers.length; i++) {
    const teacher = teachers[i];
    
    if (teacher.avatar) {
      stats.skipped++;
      progress(i + 1, teachers.length, 'المعلمين');
      continue;
    }

    const imageUrl = generatePersonImageUrl(teacher.sex, i);
    const buffer = await downloadImage(imageUrl);
    
    if (buffer) {
      const uploaded = await uploadImage(buffer, `teacher_${teacher.id}.jpg`, 'image/jpeg');
      if (uploaded) {
        await linkImage('teachers', teacher.documentId, 'avatar', uploaded.id);
      }
    }
    
    progress(i + 1, teachers.length, 'المعلمين');
  }
}

// ==================================================
// 👨‍🎓 [2/5] إضافة صور للطلاب
// ==================================================
async function addStudentImages() {
  console.log('\n👨‍🎓 [2/5] إضافة صور الطلاب...');
  const students = await getAllRecords('students');
  
  if (students.length === 0) {
    console.log('   ⚠️ لا يوجد طلاب');
    return;
  }

  for (let i = 0; i < students.length; i++) {
    const student = students[i];
    
    if (student.avatar) {
      stats.skipped++;
      progress(i + 1, students.length, 'الطلاب');
      continue;
    }

    const imageUrl = generatePersonImageUrl(student.sex, i);
    const buffer = await downloadImage(imageUrl);
    
    if (buffer) {
      const uploaded = await uploadImage(buffer, `student_${student.id}.jpg`, 'image/jpeg');
      if (uploaded) {
        await linkImage('students', student.documentId, 'avatar', uploaded.id);
      }
    }
    
    progress(i + 1, students.length, 'الطلاب');
  }
}

// ==================================================
// 👪 [3/5] إضافة صور لأولياء الأمور
// ==================================================
async function addParentImages() {
  console.log('\n👪 [3/5] إضافة صور أولياء الأمور...');
  const parents = await getAllRecords('parents');
  
  if (parents.length === 0) {
    console.log('   ⚠️ لا يوجد أولياء أمور');
    return;
  }

  for (let i = 0; i < parents.length; i++) {
    const parent = parents[i];
    
    if (parent.avatar) {
      stats.skipped++;
      progress(i + 1, parents.length, 'أولياء الأمور');
      continue;
    }

    const sex = (parent.relation_with_student === 'أم') ? 'female' : 'male';
    const imageUrl = generatePersonImageUrl(sex, i + 50);
    const buffer = await downloadImage(imageUrl);
    
    if (buffer) {
      const uploaded = await uploadImage(buffer, `parent_${parent.id}.jpg`, 'image/jpeg');
      if (uploaded) {
        await linkImage('parents', parent.documentId, 'avatar', uploaded.id);
      }
    }
    
    progress(i + 1, parents.length, 'أولياء الأمور');
  }
}

// ==================================================
// 📚 [4/5] إضافة صور للمواد (ألوان مميزة لكل مادة)
// ==================================================
async function addSubjectImages() {
  console.log('\n📚 [4/5] إضافة صور المواد...');
  const subjects = await getAllRecords('subjects');
  
  if (subjects.length === 0) {
    console.log('   ⚠️ لا يوجد مواد');
    return;
  }

  for (let i = 0; i < subjects.length; i++) {
    const subject = subjects[i];
    
    if (subject.image) {
      stats.skipped++;
      progress(i + 1, subjects.length, 'المواد');
      continue;
    }

    // الحصول على الستايل المخصص للمادة
    const style = SUBJECT_STYLES[subject.name];
    const imageUrl = generateStyledImageUrl(style, subject.id, 600, 400);
    const buffer = await downloadImage(imageUrl);
    
    if (buffer) {
      const uploaded = await uploadImage(buffer, `subject_${subject.id}.png`, 'image/png');
      if (uploaded) {
        await linkImage('subjects', subject.documentId, 'image', uploaded.id);
      }
    }
    
    progress(i + 1, subjects.length, 'المواد');
  }
}

// ==================================================
// 🏫 [5/5] إضافة صور للصفوف (ألوان متدرجة حسب المرحلة)
// ==================================================
async function addClassroomImages() {
  console.log('\n🏫 [5/5] إضافة صور الصفوف...');
  const classrooms = await getAllRecords('class-rooms');
  
  if (classrooms.length === 0) {
    console.log('   ⚠️ لا يوجد صفوف');
    return;
  }

  for (let i = 0; i < classrooms.length; i++) {
    const classroom = classrooms[i];
    
    if (classroom.image) {
      stats.skipped++;
      progress(i + 1, classrooms.length, 'الصفوف');
      continue;
    }

    // الحصول على الستايل المخصص للصف
    const style = CLASSROOM_STYLES[classroom.name];
    const imageUrl = generateStyledImageUrl(style, classroom.id, 600, 400);
    const buffer = await downloadImage(imageUrl);
    
    if (buffer) {
      const uploaded = await uploadImage(buffer, `classroom_${classroom.id}.png`, 'image/png');
      if (uploaded) {
        await linkImage('class-rooms', classroom.documentId, 'image', uploaded.id);
      }
    }
    
    progress(i + 1, classrooms.length, 'الصفوف');
  }
}

// ==================================================
// 🚀 التشغيل الرئيسي
// ==================================================
async function main() {
  const start = Date.now();
  
  console.log('╔════════════════════════════════════════════╗');
  console.log('║  📸 إضافة الصور لبيانات المدرسة           ║');
  console.log('╚════════════════════════════════════════════╝');
  console.log(`\n📡 الخادم: ${CONFIG.API_URL}`);
  console.log(`\n🎨 الألوان المخصصة:`);
  Object.entries(SUBJECT_STYLES).forEach(([subject, style]) => {
    console.log(`   • ${subject}: #${style.bg} (${style.label})`);
  });

  try {
    await addTeacherImages();
    await addStudentImages();
    await addParentImages();
    await addSubjectImages();
    await addClassroomImages();

    const duration = ((Date.now() - start) / 1000).toFixed(2);
    
    console.log('\n');
    console.log('╔════════════════════════════════════════════╗');
    console.log('║  🎉 اكتمل بنجاح!                          ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log(`\n📊 الإحصائيات النهائية:`);
    console.log(`   📤 صور مرفوعة: ${stats.uploaded}`);
    console.log(`   🔗 صور مربوطة: ${stats.linked}`);
    console.log(`   ⏭️  متخطاة (موجودة مسبقًا): ${stats.skipped}`);
    console.log(`   ❌ فشل: ${stats.failed}`);
    console.log(`   ⏱️  المدة الكلية: ${duration} ثانية`);
    console.log(`\n👉 افتح Media Library:`);
    console.log(`   ${CONFIG.API_URL.replace('/api', '')}/admin/plugins/upload\n`);
  } catch (err) {
    console.error('\n💥 خطأ فادح:', err.message);
    process.exit(1);
  }
}

main();