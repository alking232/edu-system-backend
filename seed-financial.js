const API_TOKEN = "2065e388c58cc73b21fc152b579d5112b6771e0705b89aca7595bcb4dacac1ea35350542fc518230f0652ed083abb45b8b1c3144b96080f2f0e8a14a594dae3ed04f39aa4c2095ff671af193329e3ba1e099e2cfa8fe17a0a02ec88e297bcdad22052c67b96f51a4c9cd985e64ccc880efe01c3608f1cf3f94aae71b30af193b";
const API_URL = "http://127.0.0.1:1338/api";
const CLEAR_BEFORE_IMPORT = true;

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
    const status = err?.error?.status || res.status;
    let hint = "";
    if (status === 403) hint = " ← فعّل الصلاحيات في Roles→Public";
    if (status === 404) hint = " ← الجدول غير موجود أو الـ API غير مُسجّل";
    if (status === 400) hint = " ← حقل ناقص أو قيمة Enumeration خاطئة";
    throw new Error(`فشل ${endpoint} (${status}): ` + JSON.stringify(err.error || err) + hint);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : {};
}

async function clearCollection(endpoint) {
  console.log(`🧹 مسح ${endpoint}...`);
  let count = 0;
  try {
    while (true) {
      const res = await request(`${endpoint}?pagination[page]=1&pagination[pageSize]=100`);
      if (!res.data || res.data.length === 0) break;
      for (const item of res.data) {
        await request(`${endpoint}/${item.documentId}`, { method: "DELETE" });
        count++;
      }
    }
    console.log(`🗑️ حُذف ${count} سجل من ${endpoint}`);
  } catch (err) {
    if (err.message.includes("404") || err.message.includes("Not Found")) {
      console.log(`⚠️ ${endpoint} غير موجود — تخطي`);
    } else {
      console.log(`❌ خطأ في ${endpoint}: ${err.message}`);
    }
  }
}

async function createAcademicYears() {
  console.log("\n📅 إنشاء السنوات الدراسية...");
  const yearsData = [
    { name: "2023-2024", start_date: "2023-09-01", end_date: "2024-06-30", is_current: false, is_active: true },
    { name: "2024-2025", start_date: "2024-09-01", end_date: "2025-06-30", is_current: true, is_active: true },
  ];
  const created = [];
  for (const y of yearsData) {
    const existing = await request(`/academic-years?filters[name][$eq]=${y.name}`);
    if (existing.data && existing.data.length > 0) {
      console.log(`⏭️ سنة موجودة: ${y.name}`);
      created.push(existing.data[0]);
      continue;
    }
    const created_year = await request("/academic-years", {
      method: "POST",
      body: JSON.stringify({ data: y }),
    });
    created.push(created_year.data);
    console.log(`✅ تم إنشاء السنة: ${y.name} ${y.is_current ? "(الحالية)" : ""}`);
  }
  return created;
}

async function createInvoiceTypes(academicYears) {
  console.log("\n📋 إنشاء أنواع الفواتير...");
  const typesTemplate = [
    { name: "رسوم التسجيل", code: "REG-FEE", default_amount: 100, description: "رسوم تسجيل الطالب السنوية", is_required: true },
    { name: "رسوم الفصل الأول", code: "SEM1-FEE", default_amount: 250, description: "رسوم الفصل الدراسي الأول", is_required: true },
    { name: "رسوم الفصل الثاني", code: "SEM2-FEE", default_amount: 250, description: "رسوم الفصل الدراسي الثاني", is_required: true },
    { name: "رسوم النقل المدرسي", code: "TRANS-FEE", default_amount: 150, description: "رسوم النقل المدرسي السنوية", is_required: false },
    { name: "رسوم الأنشطة", code: "ACT-FEE", default_amount: 50, description: "رسوم الأنشطة اللاصفية", is_required: false },
  ];
  const allTypes = [];
  for (const year of academicYears) {
    for (const t of typesTemplate) {
      const codeWithYear = `${t.code}-${year.name.replace("-", "")}`;
      const existing = await request(`/invoice-types?filters[code][$eq]=${codeWithYear}`);
      if (existing.data && existing.data.length > 0) {
        allTypes.push({ ...existing.data[0], yearName: year.name });
        continue;
      }
      const created = await request("/invoice-types", {
        method: "POST",
        body: JSON.stringify({
          data: { ...t, code: codeWithYear, academic_year: year.documentId, is_active: true },
        }),
      });
      allTypes.push({ ...created.data, yearName: year.name });
    }
  }
  console.log(`✅ تم إنشاء ${allTypes.length} نوع فاتورة`);
  return allTypes;
}

function generateInvoiceNumber(studentReg, typeCode, year, index) {
  return `INV-${year}-${studentReg}-${typeCode}-${String(index).padStart(2, "0")}`;
}

function generatePaymentNumber(year, index) {
  return `PAY-${year}-${String(index).padStart(4, "0")}`;
}

async function createStudentFinancialsForYear(student, typesForYear, yearName, paymentCounter) {
  const studentReg = student.reg_number || student.documentId.slice(0, 6);
  const studentTypes = typesForYear.slice(0, 3);
  const yearOffset = yearName === "2023-2024" ? 0 : 1;
  const baseYear = 2023 + yearOffset;
  let invoicesCount = 0;
  let paymentsCount = 0;

  for (let i = 0; i < studentTypes.length; i++) {
    const type = studentTypes[i];
    const amount = type.default_amount;
    const discount = Math.random() > 0.7 ? Math.floor(Math.random() * 30) : 0;
    const finalAmount = amount - discount;
    const issueDate = new Date(baseYear, 8 + i, 1).toISOString().split("T")[0];
    const dueDate = new Date(baseYear, 9 + i, 15).toISOString().split("T")[0];

    // ✅ استخدام inv_number و invoice_status (غير محجوزتين)
    const invoice = await request("/invoices", {
      method: "POST",
      body: JSON.stringify({
        data: {
          inv_number: generateInvoiceNumber(studentReg, type.code, baseYear, i + 1),
          amount: amount,
          discount: discount,
          final_amount: finalAmount,
          issue_date: issueDate,
          due_date: dueDate,
          invoice_status: "unpaid",
          student: student.documentId,
          invoice_type: type.documentId,
          is_active: true,
        },
      }),
    });
    invoicesCount++;

    const numPayments = Math.floor(Math.random() * 3) + 1;
    let remaining = finalAmount;

    for (let j = 0; j < numPayments; j++) {
      const isLast = j === numPayments - 1;
      const payAmount = isLast ? remaining : Math.floor(Math.random() * remaining) + 10;
      const actualPay = Math.min(payAmount, remaining);
      if (actualPay <= 0) break;

      const payDate = new Date(baseYear, 8 + i, 5 + j * 10).toISOString().split("T")[0];
      const methods = ["cash", "bank_transfer", "check"];
      const method = methods[Math.floor(Math.random() * methods.length)];

      // ✅ استخدام pay_number
      const payment = await request("/payments", {
        method: "POST",
        body: JSON.stringify({
          data: {
            pay_number: generatePaymentNumber(baseYear, paymentCounter.current++),
            amount: actualPay,
            payment_date: payDate,
            payment_method: method,
            reference: `REF-${Date.now()}-${j}`,
            student: student.documentId,
            is_active: true,
          },
        }),
      });
      paymentsCount++;

      await request("/invoice-payments", {
        method: "POST",
        body: JSON.stringify({
          data: {
            amount: actualPay,
            invoice: invoice.data.documentId,
            payment: payment.data.documentId,
            is_active: true,
          },
        }),
      });

      remaining -= actualPay;
    }

    const paidTotal = finalAmount - remaining;
    let newStatus = "unpaid";
    if (paidTotal >= finalAmount) newStatus = "paid";
    else if (paidTotal > 0) newStatus = "partial";

    await request(`/invoices/${invoice.data.documentId}`, {
      method: "PUT",
      body: JSON.stringify({ data: { invoice_status: newStatus } }),
    });
  }

  return { invoices: invoicesCount, payments: paymentsCount };
}

async function seed() {
  console.log("🚀 بدء توليد البيانات المالية (سنتان دراسيتان)...\n");

  if (CLEAR_BEFORE_IMPORT) {
    await clearCollection("invoice-payments");
    await clearCollection("payments");
    await clearCollection("invoices");
    await clearCollection("invoice-types");
    await clearCollection("academic-years");
  }

  const academicYears = await createAcademicYears();
  const allTypes = await createInvoiceTypes(academicYears);

  console.log("\n👥 جلب الطلاب...");
  const studentsRes = await request("/students?pagination[pageSize]=100&populate[section]=true");
  const pageCount = studentsRes.meta?.pagination?.pageCount || 1;
  let allStudents = [...studentsRes.data];
  for (let p = 2; p <= pageCount; p++) {
    const res = await request(`/students?pagination[page]=${p}&pagination[pageSize]=100&populate[section]=true`);
    allStudents = allStudents.concat(res.data);
  }
  console.log(`✅ تم جلب ${allStudents.length} طالب`);

  console.log("\n💰 إنشاء الفواتير والمدفوعات...");
  const paymentCounter = { current: 1 };
  let totalInvoices = 0;
  let totalPayments = 0;
  let errors = 0;

  for (const student of allStudents) {
    for (const year of academicYears) {
      const typesForYear = allTypes.filter(t => t.yearName === year.name);
      try {
        const result = await createStudentFinancialsForYear(student, typesForYear, year.name, paymentCounter);
        totalInvoices += result.invoices;
        totalPayments += result.payments;
      } catch (err) {
        errors++;
        if (errors <= 5) {
          console.log(`❌ خطأ مع ${student.first_name} في ${year.name}: ${err.message}`);
        }
      }
    }
  }

  console.log("\n" + "=".repeat(60));
  console.log("🎉 اكتمل توليد البيانات المالية!");
  console.log("=".repeat(60));
  console.log(`📅 السنوات الدراسية: ${academicYears.length}`);
  academicYears.forEach(y => console.log(`   - ${y.name} ${y.is_current ? "(الحالية)" : ""}`));
  console.log(`📋 أنواع الفواتير: ${allTypes.length}`);
  console.log(`👥 الطلاب: ${allStudents.length}`);
  console.log(`🧾 الفواتير: ${totalInvoices}`);
  console.log(`💵 المدفوعات: ${totalPayments}`);
  console.log(`⚠️ أخطاء: ${errors}`);
  console.log("=".repeat(60));
}

seed().catch((e) => {
  console.error("❌", e.message);
  process.exit(1);
});