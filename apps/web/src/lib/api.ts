const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002";

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = localStorage.getItem("token");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const url = `${API_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || "Request failed");
  }

  return response;
}

export const api = {
  async get<T = any>(endpoint: string): Promise<T> {
    const response = await apiRequest(endpoint, { method: "GET" });
    return response.json();
  },

  async post<T = any>(endpoint: string, data?: any): Promise<T> {
    const response = await apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async put<T = any>(endpoint: string, data?: any): Promise<T> {
    const response = await apiRequest(endpoint, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    return response.json();
  },

  async delete<T = any>(endpoint: string): Promise<T> {
    const response = await apiRequest(endpoint, { method: "DELETE" });
    return response.json();
  },
};
