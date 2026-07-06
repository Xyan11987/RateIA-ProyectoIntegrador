export const API_BASE_URL = "http://127.0.0.1:3001";

const request = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `La solicitud falló (${response.status})`);
  }

  return data;
};

export const getGatewayHealth = () => request("/health");
export const getServices = () => request("/api/services");
export const getTopRankings = () => request("/api/rankings/top");

export const createService = (service) =>
  request("/api/services", {
    method: "POST",
    body: JSON.stringify(service),
  });
