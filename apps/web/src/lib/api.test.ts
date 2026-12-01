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

  it("sends cookies with every request", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));

    await apiRequest("/businesses");

    const [, init] = fetchMock.mock.calls[0];
    expect(init.credentials).toBe("include");
    expect(init.headers["Content-Type"]).toBe("application/json");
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

  it("refreshes via cookie then retries on 401", async () => {
    localStorage.setItem("user", "{}");
    fetchMock
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 }),
      )
      .mockResolvedValueOnce(new Response("{}", { status: 200 })) // refresh ok
      .mockResolvedValueOnce(new Response("{}", { status: 200 })); // retry ok

    await apiRequest("/businesses");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const refreshCall = fetchMock.mock.calls[1];
    expect(refreshCall[0]).toContain("/auth/refresh");
    expect(refreshCall[1].credentials).toBe("include");
  });

  it("clears user and redirects when refresh also fails", async () => {
    localStorage.setItem("user", "{}");
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 }),
    );

    await expect(apiRequest("/businesses")).rejects.toThrow(
      "Session expired",
    );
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
