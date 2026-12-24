const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";
const CLEAR_BEFORE_IMPORT = true; // آمن الآن (جدول Mark ما زال فارغاً)

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

// ---------- أنواع الامتحانات الثلاثة ----------
const EXAM_TYPES = [
  { type: "quiz",    label: "اختبار قصير",       date: "2025-11-10", duration: 30, max: 20 },
  { type: "midterm", label: "امتحان منتصف العام", date: "2026-01-05", duration: 60, max: 50 },
  { type: "final",   label: "الامتحان النهائي",   date: "2026-06-01", duration: 90, max: 100 },
];

// ---------- أدوات ----------
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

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

// ---------- مسح الامتحانات القديمة ----------
async function clearExams() {
  console.log("🧹 جاري مسح الامتحانات القديمة...");
  while (true) {
    const res = await request("/exams?pagination[page]=1&pagination[pageSize]=100");
    if (!res.data || res.data.length === 0) break;
    for (const e of res.data) {
      await request(`/exams/${e.documentId}`, { method: "DELETE" });
    }
    console.log("🗑️ حُذفت دفعة...");
  }
}

// ---------- السكربت الرئيسي ----------
async function seed() {
  if (CLEAR_BEFORE_IMPORT) await clearExams();

  const { data: sections } = await request(
    "/sections?populate[class_room][populate]=educational_stage&pagination[pageSize]=100"
  );
  const { data: subjects } = await request("/subjects?populate=stages&pagination[pageSize]=100");
  if (!sections.length || !subjects.length)
    throw new Error("شغّل seed-sections و seed-subjects أولاً");

  let total = 0;

  // لكل مادة: أنشئ 3 امتحانات في كل شعبة تُدرَّس فيها
  for (const subject of subjects) {
    const target = sections.filter((sec) =>
      (subject.stages || []).some(
        (st) => st.documentId === sec.class_room?.educational_stage?.documentId
      )
    );

    let count = 0;
    for (const sec of target) {
      for (const et of EXAM_TYPES) {
        await request("/exams", {
          method: "POST",
          body: JSON.stringify({
            data: {
              title: `${et.label} - ${subject.name}`,
              exam_type: et.type,
              exam_date: addDays(et.date, randInt(0, 6)), // تنويع بسيط بالتواريخ
              duration_minutes: et.duration,
              max_mark: et.max,
              description: `${et.label} لمادة ${subject.name} — ${sec.class_room?.name} / ${sec.name}`,
              subject: subject.documentId,
              section: sec.documentId,
            },
          }),
        });
        count++;
      }
    }

    total += count;
    console.log(`✅ ${subject.name} ← ${count} امتحاناً (${target.length} شعبة × 3)`);
  }

  console.log(`🎉 اكتمل إنشاء ${total} امتحاناً!`);
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});