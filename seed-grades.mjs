const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";
const CLEAR_BEFORE_IMPORT = true;  // يستبدل الـ 6 الحالية بالسلّم الكامل

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

// ---------- سلّم التقديرات الكامل (نسب مئوية) ----------
const GRADES = [
  { name: "A+", mark_from: 95, mark_upto: 100, grade_point: 5,   comment: "ممتاز مرتفع" },
  { name: "A",  mark_from: 90, mark_upto: 94,  grade_point: 4.5, comment: "ممتاز" },
  { name: "B+", mark_from: 85, mark_upto: 89,  grade_point: 4,   comment: "جيد جداً مرتفع" },
  { name: "B",  mark_from: 80, mark_upto: 84,  grade_point: 3.5, comment: "جيد جداً" },
  { name: "C+", mark_from: 75, mark_upto: 79,  grade_point: 3,   comment: "جيد مرتفع" },
  { name: "C",  mark_from: 70, mark_upto: 74,  grade_point: 2.5, comment: "جيد" },
  { name: "D+", mark_from: 65, mark_upto: 69,  grade_point: 2,   comment: "مقبول مرتفع" },
  { name: "D",  mark_from: 60, mark_upto: 64,  grade_point: 1.5, comment: "مقبول" },
  { name: "F",  mark_from: 0,  mark_upto: 59,  grade_point: 0,   comment: "راسب — يحتاج متابعة" },
];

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

async function clearGrades() {
  console.log("🧹 جاري مسح التقديرات القديمة...");
  while (true) {
    const res = await request("/grades?pagination[page]=1&pagination[pageSize]=100");
    if (!res.data || res.data.length === 0) break;
    for (const g of res.data) {
      await request(`/grades/${g.documentId}`, { method: "DELETE" });
    }
  }
}

async function seed() {
  if (CLEAR_BEFORE_IMPORT) await clearGrades();

  for (const g of GRADES) {
    await request("/grades", {
      method: "POST",
      body: JSON.stringify({ data: g }),
    });
    console.log(`✅ ${g.name} ← ${g.mark_from}-${g.mark_upto} (${g.comment})`);
  }

  console.log("🎉 اكتمل إدخال سلّم التقديرات الكامل (9 تقديرات)!");
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});