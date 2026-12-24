const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";
const CLEAR_BEFORE_IMPORT = true;

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

// ---------- المواد الـ 12 ومراحلها ----------
const ALL = ["KG", "PRIMARY", "MIDDLE", "HIGH"];
const SUBJECTS = [
  { code: "ISL",  name: "التربية الإسلامية",  stages: ALL, description: "العقيدة والعبادة والأخلاق والسلوك" },
  { code: "ARB",  name: "اللغة العربية",      stages: ALL, description: "القراءة والكتابة والنحو والبلاغة" },
  { code: "PE",   name: "التربية الرياضية",   stages: ALL, description: "التربية البدنية والأنشطة الرياضية" },
  { code: "ART",  name: "التربية الفنية",     stages: ["KG","PRIMARY","MIDDLE"], description: "الرسم والأشغال اليدوية" },
  { code: "ENG",  name: "اللغة الإنجليزية",   stages: ["PRIMARY","MIDDLE","HIGH"], description: "قراءة وكتابة ومحادثة" },
  { code: "MATH", name: "الرياضيات",          stages: ["PRIMARY","MIDDLE","HIGH"], description: "الحساب والهندسة والجبر" },
  { code: "CS",   name: "الحاسوب",            stages: ["PRIMARY","MIDDLE","HIGH"], description: "أساسيات الحاسوب والمعلوماتية" },
  { code: "SCI",  name: "العلوم",             stages: ["PRIMARY","MIDDLE"], description: "العلوم العامة المتكاملة" },
  { code: "SOC",  name: "الاجتماعيات",        stages: ["PRIMARY","MIDDLE"], description: "التاريخ والجغرافيا والتربية الوطنية" },
  { code: "PHY",  name: "الفيزياء",           stages: ["HIGH"], description: "الفيزياء للمرحلة الثانوية" },
  { code: "CHEM", name: "الكيمياء",           stages: ["HIGH"], description: "الكيمياء للمرحلة الثانوية" },
  { code: "BIO",  name: "الأحياء",            stages: ["HIGH"], description: "علم الأحياء للمرحلة الثانوية" },
];

// ---------- أدوات ----------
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

// ---------- مسح المواد القديمة ----------
async function clearSubjects() {
  console.log("🧹 جاري مسح المواد القديمة...");
  while (true) {
    const res = await request("/subjects?pagination[page]=1&pagination[pageSize]=100");
    if (!res.data || res.data.length === 0) break;
    for (const s of res.data) {
      await request(`/subjects/${s.documentId}`, { method: "DELETE" });
      console.log(`🗑️ حُذفت: ${s.name}`);
    }
  }
}

// ---------- السكربت الرئيسي ----------
async function seed() {
  if (CLEAR_BEFORE_IMPORT) await clearSubjects();

  // خريطة رمز المرحلة ← documentId
  const { data: stages } = await request("/educational-stages?pagination[pageSize]=100");
  const stageId = {};
  stages.forEach((s) => (stageId[s.code] = s.documentId));

  for (const sub of SUBJECTS) {
    await request("/subjects", {
      method: "POST",
      body: JSON.stringify({
        data: {
          name: sub.name,
          code: sub.code,
          description: sub.description,
          stages: sub.stages.map((c) => stageId[c]).filter(Boolean),
        },
      }),
    });
    console.log(`✅ ${sub.name} ← ${sub.stages.join("، ")}`);
  }

  console.log("🎉 اكتمل إدخال 12 مادة دراسية!");
  console.log("⚠️ الآن شغّل: node seed-teachers.mjs لإعادة ربط المدرسين بالمواد!");
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});