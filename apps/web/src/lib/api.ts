export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002";

export function resolveFileUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = localStorage.getItem("token");

  const headers: Record<string, string> = {
    ...(options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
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
    if (response.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
      throw new Error("Session expired. Please log in again.");
    }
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

  async upload<T = any>(endpoint: string, formData: FormData): Promise<T> {
    const response = await apiRequest(endpoint, {
      method: "POST",
      body: formData,
    });
    return response.json();
  },
};
