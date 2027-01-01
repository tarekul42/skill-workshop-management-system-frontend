import { apiClient, apiClientPaginated } from "@/lib/api-client";
import type { FetchAuditLogsParams, PaginatedData } from "./shared";
import type { IAuditLog } from "@/types";

// ═══════════════════════════════════════════════════════════════════════
// AUDIT LOG SERVICES (admin only)
// ═══════════════════════════════════════════════════════════════════════

/**
 * Fetch audit logs with optional filters (admin). Returns paginated results.
 */
export async function getAuditLogs(
  params?: FetchAuditLogsParams
): Promise<PaginatedData<IAuditLog[]>> {
  const searchParams = new URLSearchParams();

  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.collectionName) searchParams.set("collectionName", params.collectionName);
  if (params?.action) searchParams.set("action", params.action);
  if (params?.performedBy) searchParams.set("performedBy", params.performedBy);
  if (params?.documentId) searchParams.set("documentId", params.documentId);
  if (params?.startDate) searchParams.set("startDate", params.startDate);
  if (params?.endDate) searchParams.set("endDate", params.endDate);

  const qs = searchParams.toString();
  const endpoint = `/audit${qs ? `?${qs}` : ""}`;

  return apiClientPaginated<IAuditLog[]>(endpoint);
}

/**
 * Fetch a single audit log by ID.
 */
export async function getAuditLogById(id: string): Promise<IAuditLog> {
  return apiClient<IAuditLog>(`/audit/${id}`);
}
