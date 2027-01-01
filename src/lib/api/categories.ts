import { apiClient, apiClientFormData } from "@/lib/api-client";
import type { ICategory } from "@/types";

// ═══════════════════════════════════════════════════════════════════════
// CATEGORY SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Fetch all workshop categories.
 * Uses raw `fetch` (public endpoint).
 */
export async function fetchCategories(): Promise<ICategory[]> {
  return apiClient<ICategory[]>("/category");
}

/**
 * Fetch a single category by its URL slug.
 * Uses raw `fetch` (public endpoint).
 */
export async function fetchCategoryBySlug(slug: string): Promise<ICategory> {
  return apiClient<ICategory>(`/category/${slug}`);
}

/**
 * Create a new category (multipart/form-data).
 * Fields: name, description?, file (thumbnail image)
 */
export async function createCategory(formData: FormData): Promise<ICategory> {
  return apiClientFormData<ICategory>("/category/create", {
    method: "POST",
    body: formData,
  });
}

/**
 * Update an existing category by ID (multipart/form-data).
 * Fields: name, description?, file (thumbnail image)
 */
export async function updateCategory(id: string, formData: FormData): Promise<ICategory> {
  return apiClientFormData<ICategory>(`/category/${id}`, {
    method: "PATCH",
    body: formData,
  });
}

/**
 * Delete a category by ID.
 */
export async function deleteCategory(id: string): Promise<void> {
  return apiClient<void>(`/category/${id}`, { method: "DELETE" });
}
