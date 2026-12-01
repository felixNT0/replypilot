export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002";

export function resolveFileUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${API_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

let refreshPromise: Promise<boolean> | null = null;

async function tryRefreshToken(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: "{}",
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function apiRequest(
  endpoint: string,
  options: RequestInit = {},
  _retried = false,
): Promise<Response> {
  const headers: Record<string, string> = {
    ...(options.body instanceof FormData
      ? {}
      : { "Content-Type": "application/json" }),
    ...((options.headers as Record<string, string>) || {}),
  };

  const url = `${API_URL}${endpoint}`;

  // 20s ceiling: without it a hung API/DB connection leaves pages on
  // skeletons forever. On timeout the caller's catch shows an error state.
  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
    signal: options.signal ?? AbortSignal.timeout(20000),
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
