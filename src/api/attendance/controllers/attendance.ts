import { factories } from "@strapi/strapi";

export default factories.createCoreController(
  "api::attendance.attendance",
  ({ strapi }) => ({
    async monthlyReport(ctx: any) {
      try {
        const { year, month, sectionId } = ctx.query;

        if (!year || !month) {
          ctx.status = 400;
          ctx.body = { error: { message: "year و month مطلوبان" } };
          return;
        }

        const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
        const lastDay = new Date(Number(year), Number(month), 0).getDate();
        const endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

        // ===== بناء الفلاتر =====
        const where: any = {
          date: { $gte: startDate, $lte: endDate },
        };

        if (sectionId) {
          where.section = { documentId: sectionId };
        }

        // ===== 1️⃣ جلب السجلات على دفعات صغيرة (500 في كل مرة) =====
        const BATCH_SIZE = 500;
        let allRecords: any[] = [];
        let offset = 0;
        let safetyCounter = 0; // ← حماية من اللانهائي

        while (safetyCounter < 100) {
          const batch: any[] = await strapi.db
            .query("api::attendance.attendance")
            .findMany({
              where,
              populate: {
                student: {
                  fields: [
                    "id",
                    "documentId",
                    "first_name",
                    "middle_name",
                    "last_name",
                    "reg_number",
                  ],
                },
                section: {
                  fields: ["id", "documentId", "name"],
                  populate: {
                    class_room: { fields: ["id", "name"] },
                  },
                },
              },
              orderBy: { id: "asc" },
              limit: BATCH_SIZE,
              offset,
            });

          if (!batch || batch.length === 0) break;

          allRecords = allRecords.concat(batch);
          offset += BATCH_SIZE;
          safetyCounter++;

          if (batch.length < BATCH_SIZE) break;
        }

        // ===== 2️⃣ التجميع في JavaScript =====
        const studentMap: Record<string, any> = {};

        allRecords.forEach((record) => {
          const studentId = record.student?.documentId;
          if (!studentId) return;

          if (!studentMap[studentId]) {
            studentMap[studentId] = {
              student: record.student,
              section: record.section,
              present: 0,
              absent: 0,
              late: 0,
              excused: 0,
              total: 0,
            };
          }

          studentMap[studentId].total++;
          const status = record.attend_status;
          if (status === "present") studentMap[studentId].present++;
          else if (status === "absent") studentMap[studentId].absent++;
          else if (status === "late") studentMap[studentId].late++;
          else if (status === "excused") studentMap[studentId].excused++;
        });

        // ===== 3️⃣ التحويل لمصفوفة + الفرز =====
        const report = Object.values(studentMap)
          .filter((r: any) => r.student !== null)
          .sort((a: any, b: any) => {
            const nameA = `${a.student?.first_name || ""} ${a.student?.last_name || ""}`;
            const nameB = `${b.student?.first_name || ""} ${b.student?.last_name || ""}`;
            return nameA.localeCompare(nameB, "ar");
          });

        // ===== 4️⃣ الإحصائيات العامة =====
        const summary = {
          totalRecords: allRecords.length,
          totalStudents: report.length,
          present: report.reduce((s: number, r: any) => s + r.present, 0),
          absent: report.reduce((s: number, r: any) => s + r.absent, 0),
          late: report.reduce((s: number, r: any) => s + r.late, 0),
          excused: report.reduce((s: number, r: any) => s + r.excused, 0),
          rate: 0,
        };

        summary.rate = summary.totalRecords > 0
          ? Math.round(((summary.present + summary.late) / summary.totalRecords) * 100)
          : 0;

        ctx.body = {
          data: report,
          meta: {
            year: Number(year),
            month: Number(month),
            startDate,
            endDate,
            summary,
          },
        };
      } catch (error: any) {
        strapi.log.error("Monthly report error:", error);
        ctx.status = 500;
        ctx.body = {
          error: {
            message: error?.message || "فشل توليد التقرير",
          },
        };
      }
    },
  })
);