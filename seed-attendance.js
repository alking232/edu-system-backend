const API_URL = "http://127.0.0.1:1338/api";
const API_TOKEN = "2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";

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

// ===== 1. جلب كل الطلاب =====
async function getAllStudents() {
  console.log("👥 جلب الطلاب...");
  const res = await request(
    "/students?pagination[pageSize]=100&populate[section]=true"
  );
  const total = res.meta.pagination.pageCount;
  let students = [...res.data];

  for (let p = 2; p <= total; p++) {
    const res = await request(
      `/students?pagination[page]=${p}&pagination[pageSize]=100&populate[section]=true`
    );
    students = students.concat(res.data);
  }

  console.log(`✅ تم جلب ${students.length} طالب`);
  return students;
}

// ===== 2. توليد سجلات حضور لشهر معين =====
async function generateAttendanceForMonth(students, year, month) {
  console.log(`\n📅 توليد حضور لشهر ${month}/${year}...`);

  const daysInMonth = new Date(year, month, 0).getDate();
  const statuses = ["present", "present", "present", "present", "absent", "late", "excused"];
  // 4/7 حاضر، 1/7 غائب، 1/7 متأخر، 1/7 بعذر

  let created = 0;
  let skipped = 0;

  for (const student of students) {
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(year, month - 1, day);
      const dayOfWeek = date.getDay();

      // تخطي الجمعة والسبت (عطلة)
      if (dayOfWeek === 5 || dayOfWeek === 6) {
        skipped++;
        continue;
      }

      const dateStr = date.toISOString().split("T")[0];
      const status = statuses[Math.floor(Math.random() * statuses.length)];

      try {
        await request("/attendances", {
          method: "POST",
          body: JSON.stringify({
            data: {
              student: student.documentId,
              section: student.section?.documentId || null,
              date: dateStr,
              attend_status: status,
              notes: status === "excused" ? "عذر مقبول" : "",
            },
          }),
        });
        created++;
      } catch (err) {
        // تجاهل الأخطاء (مثل التكرار)
      }
    }
  }

  console.log(`✅ تم إنشاء ${created} سجل حضور`);
  console.log(`⏭️ تم تخطي ${skipped} يوم عطلة`);
}

// ===== الدالة الرئيسية =====
async function seed() {
  console.log("🚀 بدء توليد بيانات الحضور...\n");

  const students = await getAllStudents();

  if (students.length === 0) {
    console.log("❌ لا يوجد طلاب — لا يمكن توليد الحضور");
    return;
  }

  // توليد حضور لآخر 3 أشهر
  const now = new Date();
  for (let i = 0; i < 3; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    await generateAttendanceForMonth(
      students,
      date.getFullYear(),
      date.getMonth() + 1
    );
  }

  console.log("\n" + "=".repeat(60));
  console.log("🎉 اكتمل توليد بيانات الحضور!");
  console.log("=".repeat(60));
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});