export default {
  routes: [
    {
      method: "GET",
      path: "/attendances/monthly-report",
      handler: "api::attendance.attendance.monthlyReport",
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: "GET",
      path: "/attendances",
      handler: "api::attendance.attendance.find",
      config: { policies: [] },
    },
    {
      method: "GET",
      path: "/attendances/:id",
      handler: "api::attendance.attendance.findOne",
      config: { policies: [] },
    },
    {
      method: "POST",
      path: "/attendances",
      handler: "api::attendance.attendance.create",
      config: { policies: [] },
    },
    {
      method: "PUT",
      path: "/attendances/:id",
      handler: "api::attendance.attendance.update",
      config: { policies: [] },
    },
    {
      method: "DELETE",
      path: "/attendances/:id",
      handler: "api::attendance.attendance.delete",
      config: { policies: [] },
    },
  ],
};