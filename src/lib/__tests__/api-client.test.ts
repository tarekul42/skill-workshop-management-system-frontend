import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Mock sessionStorage
const sessionStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
    _store: store,
  };
})();
Object.defineProperty(global, "sessionStorage", { value: sessionStorageMock });

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      store = {};
    }),
  };
})();
Object.defineProperty(global, "localStorage", { value: localStorageMock });

// Mock window.location.assign
const mockLocationAssign = vi.fn();
Object.defineProperty(global, "window", {
  value: {
    location: { assign: mockLocationAssign, pathname: "/" },
  },
  writable: true,
});

describe("apiClient", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorageMock.setItem("skillworkshop_access_token", "test-access-token");
  });

  afterEach(() => {
    vi.restoreAllMocks();
    sessionStorageMock.clear();
    localStorageMock.clear();
  });

  it("should attach Authorization header when access token exists", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, data: { id: "1" } }),
    });

    const { apiClient } = await import("@/lib/api-client");
    await apiClient("/test");

    const fetchCall = mockFetch.mock.calls[0];
    const headers = fetchCall[1]?.headers as Record<string, string>;
    expect(headers?.Authorization).toBe("Bearer test-access-token");
  });

  it("should not attach Authorization header when no access token", async () => {
    sessionStorageMock.removeItem("skillworkshop_access_token");

    // CSRF fetch (register is not CSRF-exempt on the backend)
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ csrfToken: "test-csrf" }),
    });
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, data: {} }),
    });

    const { apiClient } = await import("@/lib/api-client");
    await apiClient("/user/register", { method: "POST", body: {} });

    const fetchCall = mockFetch.mock.calls[1];
    const headers = fetchCall[1]?.headers as Record<string, string>;
    expect(headers?.Authorization).toBeUndefined();
    expect(headers?.["x-csrf-token"]).toBe("test-csrf");
  });

  it("should fetch CSRF token before mutating requests", async () => {
    // CSRF fetch
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ csrfToken: "test-csrf" }),
    });
    // Actual POST
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, data: { id: "123" } }),
    });

    const { apiClient } = await import("@/lib/api-client");
    await apiClient("/workshop/create", {
      method: "POST",
      body: { title: "Workshop" },
    });

    // Should have called CSRF endpoint first, then the actual endpoint
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toContain("/csrf-token");
  });

  it("should fetch CSRF token before login (backend does not exempt it)", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ csrfToken: "test-csrf" }),
    });
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          success: true,
          data: { accessToken: "token", user: {} },
        }),
    });

    const { apiClient } = await import("@/lib/api-client");
    await apiClient("/auth/login", {
      method: "POST",
      body: { email: "test@test.com", password: "pass" },
    });

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0][0]).toContain("/csrf-token");
    expect(mockFetch.mock.calls[1][0]).toContain("/auth/login");
    const headers = mockFetch.mock.calls[1][1]?.headers as Record<string, string>;
    expect(headers?.["x-csrf-token"]).toBe("test-csrf");
    expect(headers?.["X-Requested-With"]).toBe("XMLHttpRequest");
  });

  it("should skip CSRF fetch for header-protected exempt paths", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, data: {} }),
    });

    const { apiClient } = await import("@/lib/api-client");
    await apiClient("/auth/forgot-password", {
      method: "POST",
      body: { email: "test@test.com" },
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const headers = mockFetch.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers?.["X-Requested-With"]).toBe("XMLHttpRequest");
    expect(headers?.["x-csrf-token"]).toBeUndefined();
  });

  it("should throw ApiError on non-ok response", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: () => Promise.resolve({ success: false, message: "Forbidden" }),
    });

    const { apiClient } = await import("@/lib/api-client");
    await expect(apiClient("/admin/users")).rejects.toThrow("Forbidden");
  });

  it("should throw ApiError with correct status code", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ success: false, message: "Server Error" }),
    });

    const { apiClient } = await import("@/lib/api-client");
    try {
      await apiClient("/test");
      expect.unreachable("Should have thrown");
    } catch (err) {
      const apiError = err as { status: number; message: string };
      expect(apiError.status).toBe(500);
      expect(apiError.message).toBe("Server Error");
    }
  });

  it("should handle network errors gracefully", async () => {
    mockFetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    const { apiClient } = await import("@/lib/api-client");
    await expect(apiClient("/test")).rejects.toThrow("Network error");
  });

  it("should send FormData body as-is without JSON.stringify", async () => {
    // CSRF token fetch
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ csrfToken: "test-csrf" }),
    });
    // Actual POST response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, data: { id: "1" } }),
    });

    const { apiClientFormData } = await import("@/lib/api-client");
    const formData = new FormData();
    formData.append("title", "Test Workshop");

    await apiClientFormData("/workshop/create", {
      method: "POST",
      body: formData,
    });

    // The second fetch call is the actual POST (first is CSRF)
    const fetchCall = mockFetch.mock.calls[1];
    expect(fetchCall[1]?.body).toBe(formData);
    expect(fetchCall[1]?.headers).not.toHaveProperty("Content-Type");
  });

  it("should retry once with a fresh CSRF token when the backend rejects it", async () => {
    // Initial CSRF fetch
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ csrfToken: "stale-csrf" }),
    });
    // First attempt rejected for stale token
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 403,
      json: () =>
        Promise.resolve({
          success: false,
          message: "Invalid CSRF token.",
          code: "CSRF_TOKEN_INVALID",
        }),
    });
    // Fresh CSRF fetch
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ csrfToken: "fresh-csrf" }),
    });
    // Retried request succeeds
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, data: { ok: true } }),
    });

    const { apiClient } = await import("@/lib/api-client");
    const result = await apiClient<{ ok: boolean }>("/workshop/create", {
      method: "POST",
      body: { title: "Workshop" },
    });

    expect(result).toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledTimes(4);
    const retryHeaders = mockFetch.mock.calls[3][1]?.headers as Record<string, string>;
    expect(retryHeaders?.["x-csrf-token"]).toBe("fresh-csrf");
  });

  it("should set Content-Type to application/json for non-FormData bodies", async () => {
    // CSRF token fetch
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ csrfToken: "test-csrf" }),
    });
    // Actual POST response
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ success: true, data: {} }),
    });

    const { apiClient } = await import("@/lib/api-client");
    await apiClient("/test", { method: "POST", body: { key: "value" } });

    // The second fetch call is the actual POST (first is CSRF)
    const fetchCall = mockFetch.mock.calls[1];
    const headers = fetchCall[1]?.headers as Record<string, string>;
    expect(headers?.["Content-Type"]).toBe("application/json");
  });
});

describe("apiClientPaginated", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorageMock.setItem("skillworkshop_access_token", "test-access-token");
  });

  it("should return data and meta when returnMeta is true", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () =>
        Promise.resolve({
          success: true,
          data: [{ id: "1" }],
          meta: { page: 1, limit: 10, total: 1, totalPage: 1 },
        }),
    });

    const { apiClientPaginated } = await import("@/lib/api-client");
    const result = await apiClientPaginated("/workshop");

    expect(result).toHaveProperty("data");
    expect(result).toHaveProperty("meta");
    expect(result.data).toEqual([{ id: "1" }]);
    expect(result.meta).toEqual({ page: 1, limit: 10, total: 1, totalPage: 1 });
  });
});

describe("handleSessionExpired", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorageMock.setItem("skillworkshop_access_token", "old-token");
    localStorageMock.setItem("skillworkshop_user", JSON.stringify({ name: "Test" }));
  });

  it("should clear session storage and redirect to login", async () => {
    const { handleSessionExpired } = await import("@/lib/api-client");
    handleSessionExpired();

    expect(sessionStorageMock.removeItem).toHaveBeenCalledWith("skillworkshop_access_token");
    expect(localStorageMock.removeItem).toHaveBeenCalledWith("skillworkshop_user");
    expect(mockLocationAssign).toHaveBeenCalledWith("/login");
  });
});

describe("storeAccessToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should store token in sessionStorage", async () => {
    const { storeAccessToken } = await import("@/lib/api-client");
    storeAccessToken("new-token-123");

    expect(sessionStorageMock.setItem).toHaveBeenCalledWith(
      "skillworkshop_access_token",
      "new-token-123"
    );
  });
});

describe("clearAccessToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorageMock.setItem("skillworkshop_access_token", "existing-token");
  });

  it("should remove token from sessionStorage", async () => {
    const { clearAccessToken } = await import("@/lib/api-client");
    clearAccessToken();

    expect(sessionStorageMock.removeItem).toHaveBeenCalledWith("skillworkshop_access_token");
  });
});
