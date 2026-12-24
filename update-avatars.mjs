import { faker } from "@faker-js/faker";

const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";



const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

// ---------- أدوات مساعدة ----------
async function request(endpoint, options = {}) {
    const res = await fetch(`${API_URL}${endpoint}`, { headers, ...options });
    if (!res.ok) {
        const text = await res.text();
        throw new Error(`فشل ${endpoint}: ${text}`);
      }
    const text = await res.text();      // ✅ نقرأ الجسم مرة واحدة
    return text ? JSON.parse(text) : {}; // ✅ ثم نحلله من النص
  }

// ---------- جلب كل الطلاب (كل الصفحات) ----------
async function fetchAllStudents() {
  const all = [];
  let page = 1;
  while (true) {
    const res = await request(
      `/students?pagination[page]=${page}&pagination[pageSize]=100`
    );
    if (!res.data || res.data.length === 0) break;
    all.push(...res.data);
    page++;
  }
  return all;
}

// ✅ صورة فريدة لكل طالب: البذرة = الرقم المدرسي (فريد أصلاً)
function uniqueAvatar(st) {
  const num = parseInt(String(st.reg_number || "").split("-")[1] || "0", 10) || 0;
  const idx = num % 100;
  const folder = st.sex === "female" ? "women" : "men";
  return `https://randomuser.me/api/portraits/${folder}/${idx}.jpg`;
}

// ---------- السكربت الرئيسي ----------
async function updateAvatars() {
  console.log("📥 جلب كل الطلاب...");
  const students = await fetchAllStudents();
  console.log(`👥 وُجد ${students.length} طالب — جاري تحديث الـ avatar فقط...\n`);

  let updated = 0;
  let skipped = 0;

  for (const st of students) {

    const avatarUrl = uniqueAvatar(st);
    try {
      await request(`/students/${st.documentId}`, {
        method: "PUT",
        body: JSON.stringify({ data: { avatar: avatarUrl } }),
      });
      updated++;
      console.log(`✅ [${updated}/${students.length}] ${st.first_name} ${st.last_name} ← ${st.sex === "female" ? "lorelei" : "adventurer"}`);
    } catch (e) {
      console.error(`❌ فشل تحديث ${st.documentId}:`, e.message);
    }
  }

  console.log(`\n🎉 اكتمل! تحديث: ${updated} | تم تخطيهم (لديهم avatar): ${skipped}`);
}

updateAvatars().catch((e) => {
    console.error("❌", e.message, e.cause?.message || "");  // ← cause يكشف "connection refused"
    process.exit(1);
  });