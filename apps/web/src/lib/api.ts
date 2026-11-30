export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002";

export function resolveFileUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) return false;

  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    localStorage.setItem("token", data.accessToken);
    localStorage.setItem("refreshToken", data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {},
  _retried = false,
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
    // On 401, attempt a silent token refresh once before giving up
    if (response.status === 401 && !_retried && typeof window !== "undefined") {
      refreshPromise = refreshPromise || tryRefreshToken();
      const refreshed = await refreshPromise;
      refreshPromise = null;
      if (refreshed) {
        return apiRequest(endpoint, options, true);
      }
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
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
