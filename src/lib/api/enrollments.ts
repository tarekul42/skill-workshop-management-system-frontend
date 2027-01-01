import { apiClient, apiClientPaginated } from "@/lib/api-client";
import type { PaginationParams, PaginatedData } from "./shared";
import type { EnrollmentStatus, IEnrollment } from "@/types";

// ═══════════════════════════════════════════════════════════════════════
// ENROLLMENT SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Create a new enrollment for a workshop.
 */
export async function createEnrollment(
  workshop: string,
  studentCount: number
): Promise<IEnrollment> {
  return apiClient<IEnrollment>("/enrollment", {
    method: "POST",
    body: { workshop, studentCount },
  });
}

/**
 * Fetch all enrollments (admin). Returns paginated results.
 */
export async function getAllEnrollments(
  params?: PaginationParams
): Promise<PaginatedData<IEnrollment[]>> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));

  const qs = searchParams.toString();
  const endpoint = `/enrollment${qs ? `?${qs}` : ""}`;

  return apiClientPaginated<IEnrollment[]>(endpoint);
}

/**
 * Fetch the current user's own enrollments.
 */
export async function getMyEnrollments(): Promise<IEnrollment[]> {
  const res = await apiClient<{ data: IEnrollment[] } | IEnrollment[]>(
    "/enrollment/my-enrollments"
  );
  return (res as { data: IEnrollment[] }).data ?? (res as IEnrollment[]);
}

/**
 * Fetch a single enrollment by ID.
 */
export async function getEnrollmentById(id: string): Promise<IEnrollment> {
  return apiClient<IEnrollment>(`/enrollment/${id}`);
}

/**
 * Update the status of an enrollment (admin).
 */
export async function updateEnrollmentStatus(
  enrollmentId: string,
  status: EnrollmentStatus
): Promise<IEnrollment> {
  return apiClient<IEnrollment>(`/enrollment/${enrollmentId}/status`, {
    method: "PATCH",
    body: { status },
  });
}

/**
 * Delete an enrollment by ID.
 */
export async function deleteEnrollment(enrollmentId: string): Promise<void> {
  return apiClient<void>(`/enrollment/${enrollmentId}`, { method: "DELETE" });
}
