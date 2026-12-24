const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";
const CLEAR_BEFORE_IMPORT = true;

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

// ---------- حسابات المدراء ----------
const ADMINS = [
  { name: "مدير النظام", email: "admin@school.com",  password: "123456", level: "super_admin", phone: "0991234567" },
  { name: "سمير الحلبي", email: "samir@school.com",  password: "123456", level: "super_admin", phone: "0945111222" },
  { name: "رنا الدمشقي", email: "rana@school.com",   password: "123456", level: "admin",       phone: "0933333444" },
  { name: "خليل العظم",  email: "khalil@school.com", password: "123456", level: "admin",       phone: "0955555666" },
  { name: "سلمى الشامي", email: "salma@school.com",  password: "123456", level: "admin",       phone: "0967777888" },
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

// ---------- مسح المدراء القدامى ----------
async function clearAdmins() {
  console.log("🧹 مسح المدراء القدامى...");
  while (true) {
    const res = await request("/system-admins?pagination[page]=1&pagination[pageSize]=100");
    if (!res.data || res.data.length === 0) break;
    for (const a of res.data) {
      await request(`/system-admins/${a.documentId}`, { method: "DELETE" });
      console.log(`🗑️ حُذف: ${a.name}`);
    }
  }
}

// ---------- السكربت الرئيسي ----------
async function seed() {
  if (CLEAR_BEFORE_IMPORT) await clearAdmins();

  for (const a of ADMINS) {
    await request("/system-admins", {
      method: "POST",
      body: JSON.stringify({ data: a }),
    });
    const label = a.level === "super_admin" ? "مدير عام" : "مدير";
    console.log(`✅ ${a.name} ← ${label} (${a.email})`);
  }

  console.log(`🎉 اكتمل إدخال ${ADMINS.length} مدراء للنظام!`);
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});
