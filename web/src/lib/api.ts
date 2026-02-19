import axios from "axios";

export const api = axios.create({
  // baseURL: "https://api.trackademic.online/api",
  baseURL: "https://backend-536945476468.us-central1.run.app" + "/api",
  // baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
    }
    if (error.response?.data?.code === "ACCOUNT_DELETED") {
      localStorage.removeItem("token");
      window.location.href = "/deleted";
    }
    return Promise.reject(error);
  },
);

export const isAuthenticated = () => {
  return !!localStorage.getItem("token");
};
