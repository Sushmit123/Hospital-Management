import api from "./client.js";

export const loginRequest = (credentials) => api.post("/auth/login", credentials);
export const logoutRequest = () => api.post("/auth/logout");
