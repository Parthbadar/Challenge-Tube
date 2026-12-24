import axios from "axios";

export const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const API = axios.create({
    baseURL: API_BASE_URL,
    timeout: 20000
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
    return error?.message || fallback;
}

export default API;
