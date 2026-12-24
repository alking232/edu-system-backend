const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN ="2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";
const CLEAR_BEFORE_IMPORT = true;
const CONCURRENCY = 10; // إن ظهرت أخطاء قاعدة بيانات، اخفضها إلى 5

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${API_TOKEN}`,
};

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

// إعادة محاولة تلقائية (3 محاولات) ضد الأخطاء العابرة
async function withRetry(fn) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((r) => setTimeout(r, 300 * attempt));
    }
  }
}

// تنفيذ متوازي مُتحكَّم به
async function pool(tasks) {
  let index = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (index < tasks.length) {
        const i = index++;
        await tasks[i]();
      }
    })
  );
}

// جلب كل الصفحات
async function fetchAll(endpoint) {
  const all = [];
  let page = 1;
  while (true) {
    const sep = endpoint.includes("?") ? "&" : "?";
    const res = await request(`${endpoint}${sep}pagination[page]=${page}&pagination[pageSize]=100`);
    if (!res.data || res.data.length === 0) break;
    all.push(...res.data);
    page++;
  }
  return all;
}

async function clearMarks() {
  console.log("🧹 مسح العلامات القديمة...");
  while (true) {
    const res = await request("/marks?pagination[page]=1&pagination[pageSize]=100");
    if (!res.data || res.data.length === 0) break;
    await pool(res.data.map((m) => () =>
      withRetry(() => request(`/marks/${m.documentId}`, { method: "DELETE" }))
    ));
    console.log("🗑️ حُذفت دفعة...");
  }
}

async function seed() {
  if (CLEAR_BEFORE_IMPORT) await clearMarks();

  // 1) الطلاب مجمّعون حسب الشعبة + قدرة ثابتة لكل طالب
  const students = await fetchAll("/students?populate=section");
  const bySection = {};
  const ability = {};
  students.forEach((s) => {
    const secId = s.section?.documentId;
    if (secId) {
      if (!bySection[secId]) bySection[secId] = [];
      bySection[secId].push(s);
    }
    ability[s.documentId] = 0.55 + Math.random() * 0.45; // 55%-100%
  });

  // 2) كل الامتحانات
  const exams = await fetchAll("/exams?populate=section");
  console.log(`📦 ${exams.length} امتحاناً × 25 طالباً — جاري التوليد...`);

  // 3) بناء مهام الرصد
  let absentCount = 0;
  const tasks = [];

  for (const exam of exams) {
    const kids = bySection[exam.section?.documentId] || [];
    for (const st of kids) {
      const absent = Math.random() < 0.02;
      let obtained, comment = "";

      if (absent) {
        absentCount++;
        obtained = 0;
        comment = "غائب عن الامتحان";
      } else {
        // منحنى واقعي: قدرة الطالب ± ضجيج الامتحان
        const tri = (Math.random() + Math.random() + Math.random()) / 3;
        const percent = Math.min(100, Math.max(5, ability[st.documentId] * 100 + (tri - 0.5) * 30));
        obtained = Math.round((percent / 100) * exam.max_mark * 2) / 2; // دقة نصف علامة
        if (percent >= 95) comment = "أداء متميز";
        else if (percent < 50) comment = "يحتاج متابعة";
      }

      tasks.push(() =>
        withRetry(() =>
          request("/marks", {
            method: "POST",
            body: JSON.stringify({
              data: {
                mark_obtained: obtained,
                comment,
                student: st.documentId,
                exam: exam.documentId,
              },
            }),
          })
        )
      );
    }
  }

  // 4) تنفيذ مع عدّاد تقدم
  let done = 0;
  const total = tasks.length;
  await pool(
    tasks.map((t) => async () => {
      await t();
      if (++done % 2500 === 0) console.log(`✅ ${done} / ${total} علامة...`);
    })
  );

  console.log(`🎉 اكتمل رصد ${total} علامة! (منها ${absentCount} غياباً)`);
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});