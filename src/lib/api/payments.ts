import { apiClient } from "@/lib/api-client";
import type { PaymentInitResponse } from "./shared";
import type { IPayment } from "@/types";

// ═══════════════════════════════════════════════════════════════════════
// PAYMENT SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Initiate a payment for an enrollment.
 * Returns the payment gateway URL and transaction ID.
 */
export async function initPayment(enrollmentId: string): Promise<PaymentInitResponse> {
  return apiClient<PaymentInitResponse>(`/payment/init-payment/${enrollmentId}`, {
    method: "POST",
  });
}

/**
 * Validate a completed payment using the gateway validation ID.
 */
export async function validatePayment(val_id: string): Promise<IPayment> {
  return apiClient<IPayment>("/payment/validate-payment", {
    method: "POST",
    body: { val_id },
  });
}

/**
 * Refund a payment.
 */
export async function refundPayment(paymentId: string, reason: string): Promise<IPayment> {
  return apiClient<IPayment>("/payment/refund", {
    method: "POST",
    body: { paymentId, reason },
  });
}

/**
 * Get the invoice URL / data for a payment.
 */
export async function getInvoice(paymentId: string): Promise<{ invoiceUrl: string }> {
  return apiClient<{ invoiceUrl: string }>(`/payment/invoice/${paymentId}`);
}
