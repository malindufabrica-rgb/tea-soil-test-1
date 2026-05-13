// API client with Axios + auth token injection
import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("soil_auth_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 / token expiry
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("soil_auth_token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  forgotPassword: (email) => api.post("/auth/forgot-password", { email }),
  refreshToken: () => api.post("/auth/refresh"),
  logout: () => api.post("/auth/logout"),
};

// Sensor APIs
export const sensorAPI = {
  getCurrent: (deviceId) => api.get(`/sensors/${deviceId}/current`),
  getHistory: (deviceId, range) => api.get(`/sensors/${deviceId}/history`, { params: { range } }),
  getAnalytics: (deviceId, period) => api.get(`/sensors/${deviceId}/analytics`, { params: { period } }),
};

// Device APIs
export const deviceAPI = {
  getAll: () => api.get("/devices"),
  getById: (id) => api.get(`/devices/${id}`),
  create: (data) => api.post("/devices", data),
  update: (id, data) => api.put(`/devices/${id}`, data),
  delete: (id) => api.delete(`/devices/${id}`),
  triggerOTA: (id) => api.post(`/devices/${id}/ota`),
  updateSettings: (id, settings) => api.put(`/devices/${id}/settings`, settings),
};

// Alert APIs
export const alertAPI = {
  getAll: () => api.get("/alerts"),
  acknowledge: (id) => api.put(`/alerts/${id}/acknowledge`),
  delete: (id) => api.delete(`/alerts/${id}`),
  getSettings: () => api.get("/alerts/settings"),
  updateSettings: (data) => api.put("/alerts/settings", data),
};

// Analytics APIs
export const analyticsAPI = {
  getDashboard: () => api.get("/analytics/dashboard"),
  getReport: (deviceId, from, to) =>
    api.get("/analytics/report", { params: { deviceId, from, to } }),
  exportCSV: (deviceId, from, to) =>
    api.get("/analytics/export", { params: { deviceId, from, to }, responseType: "blob" }),
};

// Admin APIs
export const adminAPI = {
  getUsers: () => api.get("/admin/users"),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  getLogs: () => api.get("/admin/logs"),
  getSystemStats: () => api.get("/admin/stats"),
};

export default api;
