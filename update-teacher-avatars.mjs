const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_URL}${endpoint}`, { headers, ...options });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`فشل ${endpoint}: ${text}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : {};
}

async function fetchAllTeachers() {
  const all = [];
  let page = 1;
  while (true) {
    const res = await request(`/teachers?pagination[page]=${page}&pagination[pageSize]=100`);
    if (!res.data || res.data.length === 0) break;
    all.push(...res.data);
    page++;
  }
  return all;
}

async function main() {
  console.log("📥 جلب المعلمين...");
  const teachers = await fetchAllTeachers();
  console.log(`👥 وُجد ${teachers.length} معلماً — تحديث الأفاتار فقط...\n`);

  let i = 0;
  for (const t of teachers) {
    i++;
    const idx = i % 100;
    const folder = t.sex === "female" ? "women" : "men";
    const avatar = `https://randomuser.me/api/portraits/${folder}/${idx}.jpg`;

    await request(`/teachers/${t.documentId}`, {
      method: "PUT",
      body: JSON.stringify({ data: { avatar } }),
    });
    console.log(`✅ ${t.name} ← ${folder}/${idx}.jpg`);
  }

  console.log(`\n🎉 اكتمل تحديث ${i} معلماً بصور حقيقية مصنفة!`);
}

main().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});