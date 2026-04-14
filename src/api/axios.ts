import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests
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

// Handle response errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Clear auth data
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      
      // Set flag for components to show message
      localStorage.setItem("sessionExpired", "true");
      
      // Redirect to login with brief delay
      setTimeout(() => {
        window.location.href = "/login?reason=session_expired";
      }, 500);
      
      // Return a resolved promise to prevent error from bubbling up
      return Promise.resolve({
        data: null,
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: error.config,
      });
    }
    return Promise.reject(error);
  }
);