import api from "./api";

export const authAPI = {
  login: (credentials) => api.post("/auth/login/", credentials),
  logout: () => api.post("/auth/logout/"),
  me: () => api.get("/auth/me/"),
};

export const usersAPI = {
  list: (params) => api.get("/users/", { params }),
  create: (data) => api.post("/users/", data),
  update: (id, data) => api.patch(`/users/${id}/`, data),
  toggleActive: (id) => api.post(`/users/${id}/toggle-active/`),
  counsellors: () => api.get("/users/counsellors/"),
};

export const coursesAPI = {
  list: (params) => api.get("/courses/", { params }),
  create: (data) => api.post("/courses/", data),
  update: (id, data) => api.patch(`/courses/${id}/`, data),
  remove: (id) => api.delete(`/courses/${id}/`),
};

export const enquiriesAPI = {
  list: (params) => api.get("/enquiries/", { params }),
  detail: (id) => api.get(`/enquiries/${id}/`),
  create: (data) => api.post("/enquiries/", data),
  update: (id, data) => api.patch(`/enquiries/${id}/`, data),
  assign: (id, data) => api.post(`/enquiries/${id}/assign/`, data),
  addInteraction: (id, data) => api.post(`/enquiries/${id}/interactions/`, data),
  addFollowUp: (id, data) => api.post(`/enquiries/${id}/follow-ups/`, data),
  convert: (id, data) => api.post(`/enquiries/${id}/convert/`, data),
};

export const followUpsAPI = {
  list: (params) => api.get("/follow-ups/", { params }),
  update: (id, data) => api.patch(`/follow-ups/${id}/`, data),
};

export const admissionsAPI = {
  list: (params) => api.get("/admissions/", { params }),
  detail: (id) => api.get(`/admissions/${id}/`),
  recordPayment: (id, data) => api.post(`/admissions/${id}/payments/`, data),
};

export const paymentsAPI = {
  list: (params) => api.get("/payments/", { params }),
};

export const dashboardAPI = {
  director: () => api.get("/dashboard/director/"),
  admin: () => api.get("/dashboard/admin/"),
  manager: () => api.get("/dashboard/manager/"),
  counsellor: () => api.get("/dashboard/counsellor/"),
  accounts: () => api.get("/dashboard/accounts/"),
};
