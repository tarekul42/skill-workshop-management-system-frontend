const _BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_API_URL;

export const BACKEND_API_URL = _BACKEND_URL ?? "http://localhost:5000";

// Server-only override for server-side fetches (prefetch/SSR). Not prefixed
// with NEXT_PUBLIC_, so it is never exposed to the browser. Use it when the
// server should reach the backend at a different address than the client
// (internal URL in production, unreachable stub in E2E so client-side
// request mocks govern). Falls back to the public URL when unset.
export const SERVER_BACKEND_API_URL = process.env.BACKEND_API_URL ?? BACKEND_API_URL;

export const FRONTEND_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";

export const DASHBOARD_ROUTES = {
  SUPER_ADMIN: "/super-admin/dashboard",
  ADMIN: "/admin/dashboard",
  INSTRUCTOR: "/instructor/dashboard",
  STUDENT: "/student/dashboard",
} as const;

// ─── Demo Login Credentials ──────────────────────────────────────────

export const DEMO_CREDENTIALS = {
  student: {
    email: process.env.NEXT_PUBLIC_DEMO_STUDENT_EMAIL ?? "",
    password: process.env.NEXT_PUBLIC_DEMO_STUDENT_PASSWORD ?? "",
    label: "Student",
  },
  admin: {
    email: process.env.NEXT_PUBLIC_DEMO_ADMIN_EMAIL ?? "",
    password: process.env.NEXT_PUBLIC_DEMO_ADMIN_PASSWORD ?? "",
    label: "Admin",
  },
  instructor: {
    email: process.env.NEXT_PUBLIC_DEMO_INSTRUCTOR_EMAIL ?? "",
    password: process.env.NEXT_PUBLIC_DEMO_INSTRUCTOR_PASSWORD ?? "",
    label: "Instructor",
  },
} as const;

export type DemoRole = keyof typeof DEMO_CREDENTIALS;

// ─── Auth ───────────────────────────────────────────────────────────────

/** Cookie name that stores the user's role JWT */
export const ROLE_COOKIE = "swms_role";

/** JWT expiration duration for auth cookies */
export const AUTH_COOKIE_EXPIRES = "1d";
