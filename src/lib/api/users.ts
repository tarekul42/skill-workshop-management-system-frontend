import { apiClient, apiClientFormData, apiClientPaginated } from "@/lib/api-client";
import type { FetchUsersParams, PaginatedData } from "./shared";
import type { IUser } from "@/types";

// ═══════════════════════════════════════════════════════════════════════
// USER SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Register a new user account.
 * Accepts either JSON (object) or FormData (if file upload is needed).
 */
export async function registerUser(
  data:
    | FormData
    | {
        name: string;
        email: string;
        password: string;
        phone?: string;
        age?: number;
        address?: string;
      }
): Promise<IUser> {
  if (data instanceof FormData) {
    return apiClientFormData<IUser>("/user/register", {
      method: "POST",
      body: data,
    });
  }
  return apiClient<IUser>("/user/register", {
    method: "POST",
    body: data,
  });
}

/**
 * Get the currently authenticated user's profile.
 */
export async function getMe(): Promise<IUser> {
  return apiClient<IUser>("/user/me");
}

/**
 * Get all users (admin). Returns paginated results.
 */
export async function getAllUsers(params?: FetchUsersParams): Promise<PaginatedData<IUser[]>> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.searchTerm) searchParams.set("searchTerm", params.searchTerm);

  const qs = searchParams.toString();
  const endpoint = `/user/all-users${qs ? `?${qs}` : ""}`;

  return apiClientPaginated<IUser[]>(endpoint);
}

/**
 * Get a single user by ID.
 */
export async function getUserById(id: string): Promise<IUser> {
  return apiClient<IUser>(`/user/${id}`);
}

/**
 * Update a user's profile by ID (admin or self).
 * Accepts partial IUser fields.
 */
export async function updateUser(
  id: string,
  data: Partial<Pick<IUser, "name" | "email" | "phone" | "age" | "address" | "isActive" | "role">>
): Promise<IUser> {
  return apiClient<IUser>(`/user/${id}`, {
    method: "PATCH",
    body: data,
  });
}

/**
 * Delete a user by ID (admin only).
 */
export async function deleteUser(id: string): Promise<void> {
  return apiClient<void>(`/user/${id}`, { method: "DELETE" });
}
