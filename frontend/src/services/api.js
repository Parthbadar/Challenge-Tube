import axios from "axios";

function resolveApiBaseUrl() {
    const raw = String(import.meta.env.VITE_API_URL || "")
        .trim()
        .replace(/\/+$/, "");
    if (!raw) return "http://localhost:5000/api";
    return raw.endsWith("/api") ? raw : `${raw}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl();

const API = axios.create({
    baseURL: API_BASE_URL,
    timeout: 60000
});

// Automatically attach auth token when present
API.interceptors.request.use((config) => {
    const token = localStorage.getItem("token");
    if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export function getAuthHeaders() {
    const token = localStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
}

export function extractErrorMessage(error, fallback = "Something went wrong.") {
    if (error?.response?.data?.message) {
        return error.response.data.message;
    }
    if (error?.response?.status === 404) {
        return "API endpoint not found (404). Make sure the backend server has been restarted with the latest code.";
    }
    if (error?.code === "ECONNABORTED") {
        return `Server took too long to respond (${API_BASE_URL}). If hosted on Render free tier, wait 30 seconds and try again.`;
    }
    if (error?.message === "Network Error" || !error?.response) {
        return `Cannot connect to backend (${API_BASE_URL}). Check VITE_API_URL on frontend, CORS_ORIGIN on backend, and that the server is running.`;
    }
    return error?.message || fallback;
}

export default API;
