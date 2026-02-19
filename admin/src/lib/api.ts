import axios from "axios";

const api = axios.create({
  baseURL: "https://backend-536945476468.us-central1.run.app",
  // baseURL: "http://localhost:5000",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("admin_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
