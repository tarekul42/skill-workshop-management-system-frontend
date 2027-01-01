import { apiClient } from "@/lib/api-client";

// ═══════════════════════════════════════════════════════════════════════
// OTP SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Send an OTP to the given email address.
 */
export async function sendOtp(email: string): Promise<void> {
  return apiClient<void>("/otp/send", {
    method: "POST",
    body: { email },
  });
}

/**
 * Verify an OTP code against the given email.
 */
export async function verifyOtp(email: string, otp: string): Promise<void> {
  return apiClient<void>("/otp/verify", {
    method: "POST",
    body: { email, otp },
  });
}
