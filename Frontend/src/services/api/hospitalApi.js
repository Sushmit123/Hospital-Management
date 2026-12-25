import api from "./client.js";

export const getAdminDashboard = () => api.get("/admin/dashboard");
export const getNurseDashboard = () => api.get("/nurse/dashboard");
export const getPatients = (params) => api.get("/patients", { params });
export const getAssignedPatients = () => api.get("/nurse/patients");
export const getPatient = (patientId, isNurse) =>
  api.get(isNurse ? `/nurse/patients/${patientId}` : `/patients/${patientId}`);
export const createPatient = (payload) => api.post("/patients", payload);
export const updatePatient = (patientId, payload) => api.put(`/patients/${patientId}`, payload);
export const archivePatient = (patientId) => api.delete(`/patients/${patientId}`);
export const getEmployees = () => api.get("/employees");
export const createEmployee = (payload) => api.post("/employees", payload);
export const getVitals = (patientId) => api.get(`/patients/${patientId}/vitals`);
export const createVital = (patientId, payload) => api.post(`/patients/${patientId}/vitals`, payload);
export const getMedicines = (patientId) => api.get(`/patients/${patientId}/medicines`);
export const createMedicine = (patientId, payload) => api.post(`/patients/${patientId}/medicines`, payload);
export const getReports = (patientId) => api.get(`/patients/${patientId}/reports`);
export const uploadReport = (patientId, payload) =>
  api.post(`/patients/${patientId}/reports`, payload, {
    headers: { "Content-Type": "multipart/form-data" },
  });
export const getMedicineSchedules = () => api.get("/nurse/medicine-schedules");
export const markSchedule = (scheduleId, status) =>
  api.post(`/medicine-schedules/${scheduleId}/mark-${status}`);
