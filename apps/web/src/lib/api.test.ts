import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, apiRequest, resolveFileUrl } from "./api";

describe("apiRequest", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    localStorage.clear();
    fetchMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("attaches bearer token when present", async () => {
    localStorage.setItem("token", "tok123");
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    await apiRequest("/businesses");

    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBe("Bearer tok123");
    expect(init.headers["Content-Type"]).toBe("application/json");
  });

  it("omits Authorization header without token", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    await apiRequest("/health");
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers.Authorization).toBeUndefined();
  });

  it("does not set Content-Type for FormData", async () => {
    const fd = new FormData();
    fd.append("file", new Blob(["x"]), "x.txt");
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    await apiRequest("/upload", { method: "POST", body: fd });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers["Content-Type"]).toBeUndefined();
  });

  it("clears auth state and redirects on 401", async () => {
    localStorage.setItem("token", "expired");
    localStorage.setItem("user", "{}");
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 }),
    );

    await expect(apiRequest("/businesses")).rejects.toThrow(
      "Session expired",
    );
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });

  it("surfaces API error messages", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Not found" }), { status: 404 }),
    );
    await expect(api.get("/missing")).rejects.toThrow("Not found");
  });
});

describe("resolveFileUrl", () => {
  it("returns absolute URLs unchanged", () => {
    expect(resolveFileUrl("https://cdn.example.com/a.png")).toBe(
      "https://cdn.example.com/a.png",
    );
  });

  it("prefixes relative paths with API_URL", () => {
    expect(resolveFileUrl("/uploads/x.png")).toMatch(/localhost:3002/);
    expect(resolveFileUrl("uploads/x.png")).toMatch(/localhost:3002\/uploads/);
  });
});
