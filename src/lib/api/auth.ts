import { apiClient } from "@/lib/api-client";
import type { LoginResponse } from "./shared";

// ═══════════════════════════════════════════════════════════════════════
// AUTH SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Log in with email and password.
 * Returns tokens and the authenticated user object.
 */
export async function login(email: string, password: string): Promise<LoginResponse> {
  return apiClient<LoginResponse>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

/**
 * Refresh the access token using a stored refresh token / cookie.
 */
export async function refreshToken(): Promise<{ accessToken: string }> {
  return apiClient<{ accessToken: string }>("/auth/refresh-token", {
    method: "POST",
  });
}

/**
 * Log the current user out.
 */
export async function logout(): Promise<void> {
  return apiClient<void>("/auth/logout", { method: "POST" });
}

/**
 * Change the authenticated user's password.
 */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return apiClient<void>("/auth/change-password", {
    method: "POST",
    body: { oldPassword: currentPassword, newPassword },
  });
}

/**
 * Request a password-reset email.
 */
export async function forgotPassword(email: string): Promise<void> {
  return apiClient<void>("/auth/forgot-password", {
    method: "POST",
    body: { email },
  });
}

/**
 * Reset password using the token received via email.
 */
export async function resetPassword(token: string, newPassword: string): Promise<void> {
  return apiClient<void>("/auth/reset-password", {
    method: "POST",
    body: { token, newPassword },
  });
}
