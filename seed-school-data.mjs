const API_URL = "http://127.0.0.1:1338/api";

// ⚠️ ضع هنا التوكن: Settings → API Tokens → Full access
const API_TOKEN = "2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";


// true = حذف البيانات القديمة قبل الاستيراد (اتركها true الآن)
CLEAR_BEFORE_IMPORT = false

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

// ✅ دالة التطبيع: تدمج الحروف المكررة متتالياً ("فااطمة" ← "فاطمة")
const normalize = (s) => (s || "").replace(/(.)\1+/g, "$1");

// ------------------ البيانات ------------------
const stages = [
  { name: "رياض الأطفال", code: "KG", description: "مرحلة ما قبل المدرسة (عمر 4 - 5 سنوات)" },
  { name: "المرحلة الابتدائية", code: "PRIMARY", description: "من الصف الأول إلى السادس الابتدائي" },
  { name: "المرحلة الإعدادية", code: "MIDDLE", description: "من الصف السابع إلى التاسع (الأول - الثالث إعدادي)" },
  { name: "المرحلة الثانوية", code: "HIGH", description: "من الصف العاشر إلى الثاني عشر (الأول - الثالث ثانوي)" },
];

const classrooms = [
  { name: "رياض الأطفال - عمر 4 سنوات", name_numeric: "KG1", teacher_name: "ليلى يوسف الحوراني", stage: "KG" },
  { name: "رياض الأطفال - عمر 5 سنوات", name_numeric: "KG2", teacher_name: "رنا علي العلي", stage: "KG" },

  { name: "الصف الأول الابتدائي",  name_numeric: "1",  teacher_name: "عائشة حسين الشامي",  stage: "PRIMARY" },
  { name: "الصف الثاني الابتدائي", name_numeric: "2",  teacher_name: "أحمد عمر المحمد",    stage: "PRIMARY" },
  { name: "الصف الثالث الابتدائي", name_numeric: "3",  teacher_name: "حسين محمد اليوسف",  stage: "PRIMARY" },
  { name: "الصف الرابع الابتدائي", name_numeric: "4",  teacher_name: "هدى خالد العبدالله", stage: "PRIMARY" },
  { name: "الصف الخامس الابتدائي", name_numeric: "5",  teacher_name: "مروان حسن الشامي",   stage: "PRIMARY" },
  { name: "الصف السادس الابتدائي", name_numeric: "6",  teacher_name: "سامر محمد المصري",   stage: "PRIMARY" },

  { name: "الصف الأول الإعدادي",  name_numeric: "7", teacher_name: "زياد إبراهيم الحمود", stage: "MIDDLE" },
  { name: "الصف الثاني الإعدادي", name_numeric: "8", teacher_name: "فاطمة حسن الخليل",    stage: "MIDDLE" },
  { name: "الصف الثالث الإعدادي", name_numeric: "9", teacher_name: "خالد عمر السعيد",     stage: "MIDDLE" },

  { name: "الصف الأول الثانوي",  name_numeric: "10", teacher_name: "سارة علي المنصور",  stage: "HIGH" },
  { name: "الصف الثاني الثانوي", name_numeric: "11", teacher_name: "محمد أحمد الناصر",  stage: "HIGH" },
  { name: "الصف الثالث الثانوي", name_numeric: "12", teacher_name: "نور عبدالله الحمد", stage: "HIGH" },
];

// ------------------ دوال مساعدة ------------------
async function request(endpoint, options = {}) {
  const res = await fetch(`${API_URL}${endpoint}`, { headers, ...options });

  if (!res.ok) {
    const text = await res.text();
    let err = {};
    try { err = JSON.parse(text); } catch {}
    throw new Error(`فشل الطلب ${endpoint}: ` + JSON.stringify(err.error || err || res.status));
  }

  const text = await res.text();
  return text ? JSON.parse(text) : {};
}

async function clearAll(endpoint) {
  const { data } = await request(`${endpoint}?pagination[pageSize]=100`);
  for (const item of data) {
    await request(`${endpoint}/${item.documentId || item.id}`, { method: "DELETE" });
  }
  console.log(`🗑️ تم تفريغ ${endpoint}`);
}

// ------------------ التنفيذ ------------------
async function seed() {
  if (CLEAR_BEFORE_IMPORT) {
    await clearAll("/class-rooms");
    await clearAll("/educational-stages");
  }

  // 1) إنشاء المراحل
  const stageIds = {};
  for (const stage of stages) {
    const { data } = await request("/educational-stages", {
      method: "POST",
      body: JSON.stringify({ data: stage }),
    });
    stageIds[stage.code] = data.documentId || data.id;
    console.log(`✅ مرحلة: ${stage.name}`);
  }

  // 2) جلب المعلمين مع تطبيع أسمائهم
  const teacherIds = {};
  try {
    const { data } = await request("/teachers?pagination[pageSize]=100");
    for (const t of data) {
      if (t.name) teacherIds[normalize(t.name)] = t.documentId || t.id;
    }
    console.log(`👨🏫 عدد المعلمين المتوفرين للربط: ${Object.keys(teacherIds).length}`);
  } catch {
    console.log("⚠️ تعذر جلب المعلمين، سيتم الاستيراد بدون ربطهم");
  }

  // 3) إنشاء الصفوف مع مطابقة مطبّعة للأسماء
  for (const cls of classrooms) {
    const { stage, teacher_name, ...rest } = cls;
    const payload = { ...rest, educational_stage: stageIds[stage] };

    const matched = teacherIds[normalize(teacher_name)];
    if (matched) {
      payload.teacher = matched;
    } else {
      console.log(`⚠️ المعلم غير موجود بجدول Teacher: ${teacher_name}`);
    }

    await request("/class-rooms", {
      method: "POST",
      body: JSON.stringify({ data: payload }),
    });
    console.log(`✅ صف: ${cls.name} ← ${stage}`);
  }

  console.log("🎉 اكتمل الاستيراد بنجاح!");
}

seed().catch((e) => {
  console.error("❌ الخطأ:", e.message);
  if (e.cause) console.error("🔍 السبب الفعلي:", e.cause.code || e.cause.message || e.cause);
  process.exit(1);
});