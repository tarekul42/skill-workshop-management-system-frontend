import { apiClient } from "@/lib/api-client";
import type { ContactInput } from "@/types";

// ═══════════════════════════════════════════════════════════════════════
// CONTACT SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Submit a contact message (public).
 */
export async function submitContact(payload: ContactInput): Promise<{ _id: string }> {
  return apiClient<{ _id: string }>("/contact", {
    method: "POST",
    body: payload,
  });
}
