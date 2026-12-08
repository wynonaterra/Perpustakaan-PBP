
import axios from "axios";

// Konfigurasi backend
export const BACKEND_ORIGIN = "http://127.0.0.1:5000";
export const API_URL = `${BACKEND_ORIGIN}/api`;
export const IMAGE_URL = BACKEND_ORIGIN;

// Axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// JWT Interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;
