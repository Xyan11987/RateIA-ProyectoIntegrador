export const API_BASE_URL = "http://127.0.0.1:3001";

const request = async (path, options = {}) => {
  const token = localStorage.getItem("rateia_token");
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `La solicitud falló (${response.status})`);
  }

  return data;
};

export const login = (email, password) =>
  request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

export const register = (name, email, password) =>
  request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password }),
  });

export const getServices = () => request("/api/services");

export const getTopRankings = () => request("/api/rankings/top");

export const searchRecommendations = (problem) =>
  request("/api/recommendations/search", {
    method: "POST",
    body: JSON.stringify({ problem }),
  });

export const createReview = (review) =>
  request("/api/reviews", {
    method: "POST",
    body: JSON.stringify(review),
  });
