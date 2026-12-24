const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";


const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

const addresses = ["دمشق","ريف دمشق","حلب","حمص","حماة","اللاذقية","طرطوس","إدلب","الرقة","دير الزور","الحسكة","درعا","السويداء","القنيطرة"];

const maleProfessions = ["مهندس","طبيب","مدرس","محام","محاسب","صيدلاني","تاجر","خياط","نجار","حداد","كهربائي","ميكانيكي","سائق","فلاح","موظف حكومي","حلاق"];
const femaleProfessions = ["ربة منزل","مدرسة","طبيبة","مهندسة","محامية","محاسبة","صيدلانية","ممرضة","خياطة","موظفة حكومية"];

const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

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

async function seed() {
  let page = 1;
  let total = 0, fathers = 0, mothers = 0;

  console.log("🧓 جاري إثراء أولياء الأمور الموجودين (بدون مسح الروابط)...");

  while (true) {
    const res = await request(
      `/parents?pagination[page]=${page}&pagination[pageSize]=100&populate=father_of,mother_of`
    );
    if (!res.data || res.data.length === 0) break;

    for (const p of res.data) {
      total++;

      // ✅ اشتقاق العلاقة من الروابط الموجودة
      const relation =
        (p.father_of || []).length > 0 ? "أب" :
        (p.mother_of || []).length > 0 ? "أم" : "أب";

      relation === "أب" ? fathers++ : mothers++;

      await request(`/parents/${p.documentId}`, {
        method: "PUT",
        body: JSON.stringify({
          data: {
            email: `parent${total}@school.com`,
            password: "123456",
            address: rand(addresses),
            profession: relation === "أب" ? rand(maleProfessions) : rand(femaleProfessions),
            relation_with_student: relation,
          },
        }),
      });
    }

    console.log(`✅ عولج ${total} ولي أمر حتى الآن...`);
    page++;
  }

  console.log(`🎉 اكتمل إثراء ${total} ولي أمر: ${fathers} أب و ${mothers} أم!`);
  console.log("🔗 روابط الأبناء (father_of / mother_of) سليمة كما كانت.");
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});