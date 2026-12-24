const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN = "2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b"; // ⚠️ الصق توكنك هنا
const CLEAR_BEFORE_IMPORT = true;  // ✅ يمسح الطلاب القدامى أولاً
const STUDENTS_PER_SECTION = 25;   // ✅ 25 طالباً × 40 شعبة = 1000

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

// ---------- بنوك الأسماء الموسّعة ----------
const maleFirst = ["أحمد","محمد","علي","حسن","حسين","عمر","خالد","يوسف","إبراهيم","كريم","سامر","مروان","زياد","طارق","ليث","همام","قصي","رامي","أنس","أوس","أسامة","بشار","بلال","تميم","جابر","حسان","حمزة","دريد","رأفت","زهير","سائد","شادي","صهيب","ضياء","عمار","غيث","فراس","كرم","لؤي","معتز","مهند","نورس","هادي","يزيد","عبدالله","عبدالرحمن","عبدالكريم","محمود","مصطفى","إسماعيل","ياسر","باسل","فادي","غسان","حاتم","مازن","ناصر","نضال","وسيم","رياض","صفوان","عدنان","عصام","عماد","فؤاد","قيس","كمال","منذر","مؤيد","هاني","وائل","أيمن","إيهاب","باسم","بديع","براء","توفيق","ثابت","جمال","جلال"];

const femaleFirst = ["رنا","عائشة","سارة","مريم","فاطمة","نور","هدى","لينا","ياسمين","سلمى","جنى","ريم","دانا","شهد","لورين","تالا","مايا","كنده","أمل","إيمان","ابتسام","أسماء","أفنان","ألاء","أماني","أروى","أسيل","بيان","بيسان","تسنيم","ثريا","جمانة","جود","حلا","حنين","خولة","داليا","ديمة","رند","ريتاج","ريماس","زينب","سحر","سدين","سلاف","شام","شذى","شيرين","صبا","ضحى","عالية","غالية","غزل","غيداء","فاتن","فرح","فريال","فيروز","لارا","لمى","لميس","لونا","ليان","لين","مرح","مرام","مروة","ميس","ميار","ناديا","نجود","نسرين","نهى","هالة","هبة","هيا","هيام","ورد","يارا","يسرى"];

const lastNames = ["الحلبي","الشامي","الحمصي","المصري","العلبي","الدمشقي","الحوراني","القباني","العظم","الأيوبي","الكردي","نجار","حداد","خوري","طعمة","زهر","الزعبي","السعيد","الصالح","الضاهر","الطويل","الغانم","الفارس","القدور","المالح","الهادي","اليوسف","الإبراهيم","العلي","المحمد","الحسن","الحسين","الخليل","الرحال","الحمود","السلمان","الشهاب","العبدالله","الغنيم","الفهد","القاسم","المرعي","المصطفى","المعلوف","النصار","النعمان","الهاشمي","الياسين","الخطيب","الشقيري","العسلي","العمادي","الغراوي","الفتال","القوتلي","الكيلاني","المؤيد","البارودي","الجباوي","الدروبي"];

const addresses = ["دمشق","ريف دمشق","حلب","حمص","حماة","اللاذقية","طرطوس","إدلب","الرقة","دير الزور","الحسكة","درعا","السويداء","القنيطرة"];

// ---------- أدوات مساعدة ----------
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pad = (n, len = 4) => String(n).padStart(len, "0");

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

// ---------- مسح الطلاب القدامى ----------
async function clearStudents() {
  console.log("🧹 جاري مسح الطلاب القدامى...");
  while (true) {
    const res = await request("/students?pagination[page]=1&pagination[pageSize]=100");
    if (!res.data || res.data.length === 0) break;
    for (const s of res.data) {
      await request(`/students/${s.documentId}`, { method: "DELETE" });
      console.log(`🗑️ حُذف: ${s.first_name || s.documentId}`);
    }
  }
}

// ---------- إنشاء/إيجاد ولي أمر بدون تكرار ----------
const parentCache = new Map();
async function getOrCreateParent(fullName) {
  if (parentCache.has(fullName)) return parentCache.get(fullName);

  const found = await request(`/parents?filters[name][$eq]=${encodeURIComponent(fullName)}`);
  let docId;
  if (found.data && found.data.length) {
    docId = found.data[0].documentId; // ♻️ ولي أمر موجود (إخوة)
  } else {
    const created = await request("/parents", {
      method: "POST",
      body: JSON.stringify({
        data: { name: fullName, phone: `09${randInt(10000000, 99999999)}` },
        // ⚠️ إن كان لجدول Parent حقول إلزامية أخرى أضفها هنا
      }),
    });
    docId = created.data.documentId;
  }
  parentCache.set(fullName, docId);
  return docId;
}

// ---------- تاريخ ميلاد منطقي حسب المرحلة ----------
function birthdayFor(stageCode) {
  const ages = { KG: [4, 5], PRIMARY: [6, 11], MIDDLE: [12, 14], HIGH: [15, 17] };
  const [min, max] = ages[stageCode] || [6, 17];
  const year = 2026 - randInt(min, max);
  return `${year}-${pad(randInt(1, 12), 2)}-${pad(randInt(1, 28), 2)}`;
}

// ---------- السكربت الرئيسي ----------
async function seed() {
  if (CLEAR_BEFORE_IMPORT) await clearStudents();

  const { data: sections } = await request(
    "/sections?populate[class_room][populate]=educational_stage&pagination[pageSize]=100"
  );
  if (!sections.length) throw new Error("لا توجد شعب — شغّل seed-sections أولاً");

  let counter = 0;

  // ✅ حلقة خارجية على الشعب + داخلية 25 طالباً
  for (const section of sections) {
    const stageCode = section.class_room?.educational_stage?.code;

    for (let k = 0; k < STUDENTS_PER_SECTION; k++) {
      counter++;
      const sex = Math.random() < 0.5 ? "male" : "female";
      const first = sex === "male" ? rand(maleFirst) : rand(femaleFirst);
      const fatherFirst = rand(maleFirst);
      const last = rand(lastNames);

      const fatherId = await getOrCreateParent(`${fatherFirst} ${last}`);
      const motherId = await getOrCreateParent(`${rand(femaleFirst)} ${rand(lastNames)}`);

      const status =
        counter % 50 === 0 ? "graduated" : counter % 70 === 0 ? "transferred" : "active";

      await request("/students", {
        method: "POST",
        body: JSON.stringify({
          data: {
            first_name: first,
            middle_name: fatherFirst,
            last_name: last,
            sex,
            birthday: birthdayFor(stageCode),
            phone: `09${randInt(10000000, 99999999)}`,
            email: `student${counter}@school.com`,
            password: "123456",
            address: rand(addresses),
            reg_number: `2026-${pad(counter)}`,
            student_status: status,
            section: section.documentId,
            father: fatherId,
            mother: motherId,
          },
        }),
      });
    }

    console.log(`✅ ${section.class_room?.name} / ${section.name} ← 25 طالباً`);
  }

  console.log(`🎉 اكتمل الإدخال: ${counter} طالباً في ${sections.length} شعبة!`);
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});