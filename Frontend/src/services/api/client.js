import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  try {
    const auth = JSON.parse(localStorage.getItem("hospital_auth") || "null");
    if (auth?.token) config.headers.Authorization = `Bearer ${auth.token}`;
  } catch {
    localStorage.removeItem("hospital_auth");
  }
  return config;
});

export function getApiError(error) {
  const detail = error.response?.data?.detail;
  if (Array.isArray(detail)) return detail.map((item) => item.msg).join(", ");
  return detail || error.message || "Something went wrong. Please try again.";
}

export default api;
