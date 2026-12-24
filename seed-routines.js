const API_TOKEN = "2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";
const API_URL = "http://127.0.0.1:1338/api";
const CLEAR_BEFORE_IMPORT = true;

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday"];
const PERIODS = 6;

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

const shuffle = (arr) => arr.sort(() => Math.random() - 0.5);

async function clearRoutines() {
  console.log("🧹 مسح الجداول القديمة...");
  while (true) {
    const res = await request("/class-routines?pagination[page]=1&pagination[pageSize]=100");
    if (!res.data || res.data.length === 0) break;
    for (const r of res.data) {
      await request(`/class-routines/${r.documentId}`, { method: "DELETE" });
    }
    console.log("🗑️ حُذفت دفعة...");
  }
}

function dayPlan(subjects) {
  if (!subjects.length) return [];
  const plan = [];
  let pool = shuffle([...subjects]);
  for (let p = 0; p < PERIODS; p++) {
    if (pool.length === 0) pool = shuffle([...subjects]);
    let pick = pool.pop();
    if (!pick) break;
    if (plan.length && pick.code === plan[plan.length - 1].code && pool.length) {
      const alt = pool.pop();
      pool.push(pick);
      pick = alt;
    }
    plan.push(pick);
  }
  return plan;
}

async function seed() {
  if (CLEAR_BEFORE_IMPORT) await clearRoutines();

  // ✅ نجلب الشعب مع معلميه (العلاقة الموثقة في Strapi)
  const { data: sections } = await request(
    "/sections?populate[class_room][populate]=educational_stage&populate[teachers]=true&pagination[pageSize]=100"
  );
  const { data: subjects } = await request(
    "/subjects?populate=stages&pagination[pageSize]=100"
  );
  const { data: teachers } = await request(
    "/teachers?populate=subjects&pagination[pageSize]=100"
  );

  // ✅ خريطة: subjectId → [teacherIds] (من Teacher.subjects)
  const teachersBySubject = {};
  teachers.forEach((t) => {
    (t.subjects || []).forEach((sub) => {
      if (!teachersBySubject[sub.documentId]) {
        teachersBySubject[sub.documentId] = [];
      }
      teachersBySubject[sub.documentId].push(t.documentId);
    });
  });

  // ✅ خريطة: sectionId → [teacherIds] (من Section.teachers — العلاقة الموثقة)
  const teachersBySection = {};
  sections.forEach((s) => {
    if (s.teachers && s.teachers.length > 0) {
      teachersBySection[s.documentId] = s.teachers.map((t) => t.documentId);
    }
  });

  let total = 0, missing = 0, noTeacherInSection = 0;

  for (const section of sections) {
    const stageId = section.class_room?.educational_stage?.documentId;
    const stageSubjects = subjects.filter((s) =>
      (s.stages || []).some((st) => st.documentId === stageId)
    );

    if (!stageId || stageSubjects.length === 0) {
      console.log(`⚠️ تخطي ${section.class_room?.name || "؟"} / ${section.name}: المرحلة أو موادها مفقودة`);
      continue;
    }

    // ✅ معلمو هذه الشعبة (من العلاقة الموثقة)
    const sectionTeachers = teachersBySection[section.documentId] || [];

    if (sectionTeachers.length === 0) {
      console.log(`⚠️ ${section.class_room?.name} / ${section.name}: لا يوجد معلمون مرتبطون بالشعبة — اربطهم من Strapi!`);
      noTeacherInSection++;
      continue;
    }

    for (const day of DAYS) {
      const plan = dayPlan(stageSubjects);
      for (let p = 0; p < plan.length; p++) {
        const subject = plan[p];

        // ✅ معلمو المادة
        const subjectTeachers = teachersBySubject[subject.documentId] || [];

        // ✅ تقاطع: معلم يدرس المادة + مرتبط بالشعبة
        const common = subjectTeachers.filter((id) =>
          sectionTeachers.includes(id)
        );

        let teacherId = null;
        if (common.length > 0) {
          teacherId = common[Math.floor(Math.random() * common.length)];
        } else if (subjectTeachers.length > 0) {
          // fallback: أي معلم يدرس المادة (حتى لو غير مرتبط بالشعبة)
          teacherId = subjectTeachers[Math.floor(Math.random() * subjectTeachers.length)];
        }

        if (!teacherId) {
          missing++;
          continue;
        }

        await request("/class-routines", {
          method: "POST",
          body: JSON.stringify({
            data: {
              day,
              period_number: p + 1,
              section: section.documentId,
              subject: subject.documentId,
              teacher: teacherId,
            },
          }),
        });
        total++;
      }
    }
    console.log(`✅ ${section.class_room?.name} / ${section.name} ← جدول أسبوع كامل (${sectionTeachers.length} معلم)`);
  }

  console.log(`\n🎉 اكتمل توليد ${total} حصة دراسية!`);
  if (missing) console.log(`⚠️ ${missing} حصة بدون معلم (لا يوجد معلم يدرس المادة)`);
  if (noTeacherInSection) console.log(`⚠️ ${noTeacherInSection} شعبة بدون معلمين مرتبطين — اربطهم من Strapi!`);
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});