const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";
const CLEAR_BEFORE_IMPORT = true;

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

// ---------- بنوك أسماء موسّعة (لتفادي التكرار) ----------
const maleFirst = [
  "أحمد","محمد","علي","حسن","حسين","عمر","خالد","يوسف","إبراهيم","كريم",
  "سامر","مروان","زياد","طارق","ليث","همام","قصي","رامي","فادي","مازن",
  "غسان","نزار","وليد","باسم","عماد","أيمن","عادل","حازم","منير","وسيم",
  "جمال","سامي","رائد","أنس","بلال","أسامة","فارس","نبيل","توفيق","إلياس"
];
const femaleFirst = [
  "رنا","عائشة","سارة","مريم","فاطمة","نور","هدى","لينا","ياسمين","سلمى",
  "جنى","ريم","دانا","شهد","لورين","تالا","مايا","كنده","غادة","هالة",
  "نادية","سمر","لمى","رولى","دينا","هيفاء","أمل","رشا","رؤى","نجوى",
  "عبير","سوسن","هنا","لميس","رؤى","ريما","صفاء","سعاد","ميساء","إيمان"
];
const lastNames = [
  "الحلبي","الشامي","الحمصي","المصري","العلبي","الدمشقي","الحوراني","القباني",
  "العظم","الأيوبي","الكردي","نجار","حداد","خوري","طعمة","زهر",
  "الأشقر","الأسمر","القاسم","السيد","الزعبي","المقداد","الطرابلسي","البعلبكي",
  "الجباوي","الدرعاني","الرفاعي","الخطيب"
];
const addresses = ["دمشق","ريف دمشق","حلب","حمص","حماة","اللاذقية","طرطوس","إدلب","الرقة","دير الزور","الحسكة","درعا","السويداء","القنيطرة"];

// ============================================================
// 🎯 مجموعات الاختصاص (نفس ما لديك)
// ============================================================
const GROUPS = [
  { name: "مربية روضة (كل الأنشطة)",     subjects: "KG_ALL", stages: ["KG"], per: 1 },
  { name: "معلم صف ابتدائي",             subjects: ["ISL","ARB","MATH","SCI","SOC"], stages: ["PRIMARY"], per: 1 },
  { name: "إنجليزي ابتدائي",             subjects: ["ENG"],  stages: ["PRIMARY"], per: 3 },
  { name: "رياضية ابتدائي",              subjects: ["PE"],   stages: ["PRIMARY"], per: 5 },
  { name: "فنون + حاسوب ابتدائي",        subjects: ["ART","CS"], stages: ["PRIMARY"], per: 3 },
  { name: "عربي إعدادي",                 subjects: ["ARB"],  stages: ["MIDDLE"], per: 3 },
  { name: "عربي ثانوي",                  subjects: ["ARB"],  stages: ["HIGH"],   per: 3 },
  { name: "إنجليزي إعدادي",              subjects: ["ENG"],  stages: ["MIDDLE"], per: 3 },
  { name: "إنجليزي ثانوي",               subjects: ["ENG"],  stages: ["HIGH"],   per: 3 },
  { name: "رياضيات + علوم إعدادي",       subjects: ["MATH","SCI"], stages: ["MIDDLE"], per: 2 },
  { name: "اجتماعيات إعدادي",            subjects: ["SOC"],  stages: ["MIDDLE"], per: 3 },
  { name: "تربية إسلامية (إعدادي+ثانوي)", subjects: ["ISL"],  stages: ["MIDDLE","HIGH"], per: 6 },
  { name: "رياضية إعدادي",               subjects: ["PE"],   stages: ["MIDDLE"], per: 4 },
  { name: "فنون + حاسوب إعدادي",         subjects: ["ART","CS"], stages: ["MIDDLE"], per: 3 },
  { name: "رياضيات ثانوي",               subjects: ["MATH"], stages: ["HIGH"],   per: 3 },
  { name: "فيزياء + كيمياء ثانوي",       subjects: ["PHY","CHEM"], stages: ["HIGH"], per: 3 },
  { name: "أحياء ثانوي",                 subjects: ["BIO"],  stages: ["HIGH"],   per: 3 },
  { name: "حاسوب ثانوي",                 subjects: ["CS"],   stages: ["HIGH"],   per: 3 },
  { name: "رياضية ثانوي",                subjects: ["PE"],   stages: ["HIGH"],   per: 4 },
];

// ---------- أدوات ----------
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pad = (n, len = 2) => String(n).padStart(len, "0");

const usedNames = new Set();
function genName(sex) {
  let name;
  let attempts = 0;
  do {
    name = `${sex === "male" ? rand(maleFirst) : rand(femaleFirst)} ${rand(lastNames)}`;
    attempts++;
    if (attempts > 100) {
      // fallback: أضف رقماً لتجنب الحلقة اللانهائية
      name += ` ${attempts}`;
      break;
    }
  } while (usedNames.has(name));
  usedNames.add(name);
  return name;
}

// ✅ صور حقيقية مصنفة جنسياً — الفهرس من العدّاد
function uniqueAvatar(sex, counter) {
  const idx = counter % 100;
  const folder = sex === "female" ? "women" : "men";
  return `https://randomuser.me/api/portraits/${folder}/${idx}.jpg`;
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

async function clearTeachers() {
  console.log("🧹 جاري مسح المدرسين القدامى...");
  while (true) {
    const res = await request("/teachers?pagination[page]=1&pagination[pageSize]=100");
    if (!res.data || res.data.length === 0) break;
    for (const t of res.data) {
      await request(`/teachers/${t.documentId}`, { method: "DELETE" });
    }
    console.log("🗑️ حُذفت دفعة...");
  }
}

// ---------- السكربت الرئيسي ----------
async function seed() {
  if (CLEAR_BEFORE_IMPORT) await clearTeachers();

  const { data: sections } = await request(
    "/sections?populate[class_room][populate]=educational_stage&pagination[pageSize]=100"
  );
  const { data: subjects } = await request("/subjects?populate=stages&pagination[pageSize]=100");
  if (!sections.length || !subjects.length)
    throw new Error("شغّل seed-sections و seed-subjects أولاً");

  const subjectByCode = {};
  subjects.forEach((s) => (subjectByCode[s.code] = s));
  const stageOf = (sec) => sec.class_room?.educational_stage?.code;

  let counter = 0;

  for (const g of GROUPS) {
    const subjectDocs =
      g.subjects === "KG_ALL"
        ? subjects.filter((s) => (s.stages || []).some((st) => st.code === "KG"))
        : g.subjects.map((c) => subjectByCode[c]).filter(Boolean);

    const target = sections.filter((sec) => {
      const code = stageOf(sec);
      return (
        g.stages.includes(code) &&
        subjectDocs.some((s) => (s.stages || []).some((st) => st.code === code))
      );
    });

    for (let i = 0; i < target.length; i += g.per) {
      const chunk = target.slice(i, i + g.per);
      counter++;
      const sex = Math.random() < 0.5 ? "male" : "female";
      const name = genName(sex);

      // ✅ بيانات المعلم + avatar
      const teacherData = {
        name,
        sex,
        birthday: `${randInt(1975, 2000)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`,
        phone: `09${randInt(10000000, 99999999)}`,
        email: `teacher${counter}@school.com`,
        address: rand(addresses),
        avatar: uniqueAvatar(sex, counter),  // ✅ avatar مباشر (حقل Text)
        subjects: subjectDocs.map((s) => s.documentId),
        sections: chunk.map((c) => c.documentId),
      };

      // ✅ حقل password: أبقِه فقط إن كان حقل نص في Strapi — وإلا احذفه
      // teacherData.password = "123456";

      await request("/teachers", {
        method: "POST",
        body: JSON.stringify({ data: teacherData }),
      });

      console.log(`✅ ${name} ← ${g.name} (${chunk.length} شعب)`);
    }
  }

  console.log(`🎉 اكتمل إنشاء ${counter} مدرساً مع أفاتار فريد لكل واحد!`);
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});