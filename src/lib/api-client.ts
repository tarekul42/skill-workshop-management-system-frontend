import { BROWSER_BACKEND_API_URL, SERVER_BACKEND_API_URL } from "./constants";

// Server-side calls (SSR/prefetch) may use a server-only backend address;
// browser calls use the same-origin Next.js proxy so CSRF cookies remain
// first-party (see next.config.ts rewrites).
function apiBaseUrl(): string {
  return typeof window === "undefined" ? SERVER_BACKEND_API_URL : BROWSER_BACKEND_API_URL;
}

// ─── Auth session expired helper ──────────────────────────────────

export function handleSessionExpired(): void {
  if (typeof window === "undefined") return;
  clearAccessToken();
  localStorage.removeItem("skillworkshop_user");
  document.cookie = "swms_role=;path=/;max-age=0;SameSite=Lax";

  // Avoid redirect loops: don't redirect if already on an auth page
  const currentPath = window.location.pathname;
  const authPages = ["/login", "/register", "/forgot-password", "/reset-password", "/verify-otp"];
  const isOnAuthPage = authPages.some((p) => currentPath === p || currentPath.startsWith(`${p}/`));
  if (isOnAuthPage) return;

  // Hard navigation is intentional here: this is a non-React module with no
  // router access, and a full page load purges in-memory state (React Query
  // cache, component state) tied to the expired session before login.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/login");
}

// Paths the backend exempts from the CSRF token itself. Login and
// register are NOT exempt on the backend, so they must fetch and send
// the token like any other mutating request.
const CSRF_EXEMPT_PATHS = [
  "/auth/forgot-password",
  "/otp/send",
  "/otp/verify",
  "/auth/google",
  "/auth/exchange-code",
  "/auth/refresh-token",
];

function isCsrfExempt(endpoint: string): boolean {
  return CSRF_EXEMPT_PATHS.some((p) => endpoint.startsWith(p));
}

// Auth endpoints where a 401 means "bad credentials / no session", not
// "expired access token" — never attempt a token refresh for these.
const NO_REFRESH_PATHS = [
  "/user/register",
  "/auth/login",
  "/auth/forgot-password",
  "/otp/send",
  "/otp/verify",
  "/auth/google",
  "/auth/exchange-code",
  "/auth/refresh-token",
];

function isNoRefresh(endpoint: string): boolean {
  return NO_REFRESH_PATHS.some((p) => endpoint.startsWith(p));
}

const TOKEN_KEY = "skillworkshop_access_token";

function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

function setAccessToken(token: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(TOKEN_KEY);
}

export function storeAccessToken(token: string): void {
  setAccessToken(token);
}

const SESSION_EXPIRED_MSG = "Session expired. Please log in again.";

// Deduplicates concurrent CSRF token fetches. Two parallel first-time
// mutations would otherwise race: each would create its own session/token
// pair, and the last response's cookie would invalidate the other request.
let csrfTokenRequest: Promise<string | null> | null = null;

async function fetchCsrfToken(authToken: string | null): Promise<string | null> {
  if (!csrfTokenRequest) {
    csrfTokenRequest = (async () => {
      try {
        const res = await fetch(`${apiBaseUrl()}/csrf-token`, {
          headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
          credentials: "include",
          cache: "no-store",
        });
        if (!res.ok) return null;
        const data = (await res.json()) as { csrfToken?: unknown };
        return typeof data?.csrfToken === "string" && data.csrfToken.length > 0
          ? data.csrfToken
          : null;
      } catch {
        return null;
      } finally {
        csrfTokenRequest = null;
      }
    })();
  }
  return csrfTokenRequest;
}

// Refresh mutex to prevent concurrent token refresh calls
let isRefreshing = false;
let refreshPromise: Promise<Response> | null = null;

async function attemptTokenRefresh(
  fetchHeaders: Record<string, string>,
  url: string,
  fetchOptions: RequestInit
): Promise<Response> {
  // Mutex: if a refresh is already in progress, reuse that promise
  if (isRefreshing && refreshPromise) {
    await refreshPromise;
    // After the in-flight refresh completes, update the token in headers
    const currentToken = getAccessToken();
    if (currentToken) {
      fetchHeaders["Authorization"] = `Bearer ${currentToken}`;
    }
    return fetch(url, fetchOptions);
  }

  isRefreshing = true;
  refreshPromise = (async () => {
    try {
      const refreshRes = await fetch(`${apiBaseUrl()}/auth/refresh-token`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        credentials: "include",
      });

      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        if (refreshData?.data?.accessToken) {
          setAccessToken(refreshData.data.accessToken);
        }
        return refreshRes;
      }

      handleSessionExpired();
      throw new Error(SESSION_EXPIRED_MSG);
    } catch (err) {
      if (err instanceof Error && err.message === SESSION_EXPIRED_MSG) throw err;
      handleSessionExpired();
      throw new Error(SESSION_EXPIRED_MSG);
    } finally {
      isRefreshing = false;
      refreshPromise = null;
    }
  })();

  await refreshPromise;
  // Update headers with the refreshed token before retrying
  const currentToken = getAccessToken();
  if (currentToken) {
    fetchHeaders["Authorization"] = `Bearer ${currentToken}`;
  }
  return fetch(url, fetchOptions);
}

// ─── Unified API client ───────────────────────────────────────────────

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface PaginatedResult<T> {
  data: T;
  meta: PaginationMeta;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiClientOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  skipCsrf?: boolean;
  returnMeta?: boolean;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data: unknown = null) {
    super(message);
    this.status = status;
    this.data = data;
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiClientOptions & { returnMeta: true }
): Promise<PaginatedResult<T>>;
export async function apiRequest<T>(
  endpoint: string,
  options?: ApiClientOptions & { returnMeta?: false }
): Promise<T>;
export async function apiRequest<T>(
  endpoint: string,
  options: ApiClientOptions = {}
): Promise<T | PaginatedResult<T>> {
  const { method = "GET", body, headers = {}, skipCsrf = false, returnMeta = false } = options;

  const url = `${apiBaseUrl()}${endpoint}`;
  const isFormData = body instanceof FormData;

  const fetchHeaders: Record<string, string> = { ...headers };

  if (!isFormData && !fetchHeaders["Content-Type"]) {
    fetchHeaders["Content-Type"] = "application/json";
  }

  const token = getAccessToken();
  if (token) {
    fetchHeaders["Authorization"] = `Bearer ${token}`;
  }

  const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  if (isMutating) {
    // Backend header-protected exempt paths (forgot-password, OTP,
    // exchange-code, refresh-token) require this custom header.
    fetchHeaders["X-Requested-With"] = "XMLHttpRequest";
  }
  const needsCsrf = isMutating && !isCsrfExempt(endpoint) && !skipCsrf;
  if (needsCsrf) {
    const csrfToken = await fetchCsrfToken(token);
    if (csrfToken) {
      fetchHeaders["x-csrf-token"] = csrfToken;
    }
  }

  const fetchOptions: RequestInit = {
    method,
    headers: fetchHeaders,
    credentials: "include",
  };

  if (body !== undefined) {
    fetchOptions.body = isFormData ? (body as FormData) : JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(url, fetchOptions);
  } catch (err) {
    console.error("Network error during API request:", err);
    throw new ApiError(0, "Network error. Please check your internet connection.");
  }

  if (response.status === 401 && !isNoRefresh(endpoint)) {
    response = await attemptTokenRefresh(fetchHeaders, url, fetchOptions);
  }

  let json = (await response.json().catch(() => null)) as ApiResponse<T> & {
    code?: string;
  };

  // A CSRF token can go stale (e.g. the cookie was cleared or rotated).
  // Fetch a fresh token once and replay the request before surfacing 403.
  if (needsCsrf && response.status === 403 && json?.code === "CSRF_TOKEN_INVALID") {
    const freshToken = await fetchCsrfToken(getAccessToken());
    if (freshToken) {
      fetchHeaders["x-csrf-token"] = freshToken;
      try {
        response = await fetch(url, fetchOptions);
        json = (await response.json().catch(() => null)) as ApiResponse<T> & {
          code?: string;
        };
      } catch (err) {
        console.error("Network error during API request retry:", err);
        throw new ApiError(0, "Network error. Please check your internet connection.");
      }
    }
  }

  if (!response.ok || !json?.success) {
    const status = response.status;
    const message = json?.message ?? `Request failed with status ${status}`;

    // Log critical errors
    if (status >= 500) {
      console.error(`[API Server Error] ${method} ${endpoint}:`, json || status);
    }

    throw new ApiError(status, message, json?.data);
  }

  if (returnMeta) {
    return {
      data: json.data,
      meta: json.meta ?? { page: 1, limit: 10, total: 0, totalPage: 1 },
    };
  }

  return json.data;
}

// ─── Legacy Wrapper Aliases ───────────────────────────────────────────

export async function apiClient<T>(
  endpoint: string,
  options: Omit<ApiClientOptions, "returnMeta"> = {}
): Promise<T> {
  return apiRequest<T>(endpoint, { ...options, returnMeta: false });
}

export async function apiClientPaginated<T>(
  endpoint: string,
  options: Omit<ApiClientOptions, "returnMeta"> = {}
): Promise<PaginatedResult<T>> {
  return apiRequest<T>(endpoint, { ...options, returnMeta: true });
}

export async function apiClientFormData<T>(
  endpoint: string,
  options: Omit<ApiClientOptions, "returnMeta"> & { body: FormData }
): Promise<T> {
  return apiRequest<T>(endpoint, { ...options, returnMeta: false });
}
