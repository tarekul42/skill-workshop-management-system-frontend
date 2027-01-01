import { apiClient, apiClientFormData, apiClientPaginated } from "@/lib/api-client";
import type { FetchWorkshopsParams, PaginatedData } from "./shared";
import type { ICategory, ILevel, IWorkshop } from "@/types";

// ═══════════════════════════════════════════════════════════════════════
// WORKSHOP SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Fetch a paginated list of workshops with optional filters.
 * Uses raw `fetch` because the response includes `meta` alongside `data`.
 */
export async function fetchWorkshops(
  params?: FetchWorkshopsParams
): Promise<PaginatedData<IWorkshop[]>> {
  const searchParams = new URLSearchParams();

  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.searchTerm) searchParams.set("searchTerm", params.searchTerm);
  if (params?.category) searchParams.set("category", params.category);
  if (params?.level) searchParams.set("level", params.level);
  if (params?.sort) searchParams.set("sort", params.sort);

  const queryString = searchParams.toString();
  const endpoint = `/workshop${queryString ? `?${queryString}` : ""}`;

  return apiClientPaginated<IWorkshop[]>(endpoint);
}

/**
 * Fetch a single workshop by its URL slug.
 * Uses raw `fetch` (public endpoint).
 */
export async function fetchWorkshopBySlug(slug: string): Promise<IWorkshop> {
  const data = await apiClient<{ data: IWorkshop } | IWorkshop>(`/workshop/${slug}`);
  return (data as { data: IWorkshop }).data ?? (data as IWorkshop);
}

/**
 * Create a new workshop (multipart/form-data).
 *
 * Build a `FormData` object and call this function. Example fields:
 *   title, description, location, price, startDate, endDate,
 *   level (category id), category (level id),
 *   whatYouLearn[], prerequisites[], benefits[], syllabus[],
 *   maxSeats, minAge, files[]
 */
export async function createWorkshop(formData: FormData): Promise<IWorkshop> {
  return apiClientFormData<IWorkshop>("/workshop/create", {
    method: "POST",
    body: formData,
  });
}

/**
 * Update an existing workshop by ID (multipart/form-data).
 *
 * Same fields as create, plus an optional `deleteImages[]` field
 * containing image URLs that should be removed.
 */
export async function updateWorkshop(id: string, formData: FormData): Promise<IWorkshop> {
  return apiClientFormData<IWorkshop>(`/workshop/${id}`, {
    method: "PATCH",
    body: formData,
  });
}

/**
 * Delete a workshop by ID.
 */
export async function deleteWorkshop(id: string): Promise<void> {
  return apiClient<void>(`/workshop/${id}`, { method: "DELETE" });
}

// ─── Workshop Levels ────────────────────────────────────────────────

/**
 * Fetch all workshop difficulty levels.
 * Uses raw `fetch` (public endpoint).
 */
export async function fetchWorkshopLevels(): Promise<ILevel[]> {
  const data = await apiClient<{ data: ILevel[] } | ILevel[]>("/workshop/levels");
  return (data as { data: ILevel[] }).data ?? (data as ILevel[]);
}

/**
 * Fetch a single workshop by ID.
 * Uses raw `fetch` (handles double-nested response from detail endpoint).
 */
export async function fetchWorkshopById(id: string): Promise<IWorkshop> {
  const data = await apiClient<{ data: IWorkshop } | IWorkshop>(`/workshop/${id}`);
  return (data as { data: IWorkshop }).data ?? (data as IWorkshop);
}

// ─── Workshop Enrichment Helpers ────────────────────────────────────

/**
 * Safely extract the category name from a workshop field that may be
 * a plain ObjectId string or a populated ICategory object.
 */
export function getCategoryName(category: string | ICategory | undefined): string {
  if (!category || typeof category === "string") return "";
  return category.name ?? "";
}

/**
 * Safely extract the level name from a workshop field that may be
 * a plain ObjectId string or a populated ILevel object.
 */
export function getLevelName(level: string | ILevel | undefined): string {
  if (!level || typeof level === "string") return "";
  return level.name ?? "";
}

/**
 * Safely extract the category _id from a workshop field that may be
 * a plain ObjectId string or a populated ICategory object.
 */
export function getCategoryId(category: string | ICategory | undefined): string {
  if (!category) return "";
  return typeof category === "string" ? category : (category._id ?? "");
}

/**
 * Safely extract the level _id from a workshop field that may be
 * a plain ObjectId string or a populated ILevel object.
 */
export function getLevelId(level: string | ILevel | undefined): string {
  if (!level) return "";
  return typeof level === "string" ? level : (level._id ?? "");
}

/**
 * Safely extract the creator name from a workshop's createdBy field that
 * may be a plain ObjectId string or a populated user object.
 */
export function getCreatorName(
  createdBy: string | { _id: string; name: string; email: string } | undefined
): string {
  if (!createdBy || typeof createdBy === "string") return "";
  return createdBy.name ?? "";
}

/**
 * Resolve category/level ObjectId strings to full objects.
 * If the value is already a populated object, returns it as-is.
 */
export function enrichWorkshop(
  workshop: IWorkshop,
  categories: ICategory[],
  levels: ILevel[]
): IWorkshop {
  return {
    ...workshop,
    category:
      typeof workshop.category === "string"
        ? ((categories.find((c) => c._id === workshop.category) as ICategory) ?? workshop.category)
        : workshop.category,
    level:
      typeof workshop.level === "string"
        ? ((levels.find((l) => l._id === workshop.level) as ILevel) ?? workshop.level)
        : workshop.level,
  };
}

/**
 * Enrich an array of workshops with resolved category/level objects.
 */
export function enrichWorkshops(
  workshops: IWorkshop[],
  categories: ICategory[],
  levels: ILevel[]
): IWorkshop[] {
  return workshops.map((w) => enrichWorkshop(w, categories, levels));
}

/**
 * Fetch a single level by ID.
 */
export async function getWorkshopLevelById(id: string): Promise<ILevel> {
  return apiClient<ILevel>(`/workshop/levels/${id}`);
}

/**
 * Create a new workshop level.
 */
export async function createLevel(name: string): Promise<ILevel> {
  return apiClient<ILevel>("/workshop/create-level", {
    method: "POST",
    body: { name },
  });
}

/**
 * Rename an existing workshop level.
 */
export async function updateLevel(id: string, name: string): Promise<ILevel> {
  return apiClient<ILevel>(`/workshop/levels/${id}`, {
    method: "PATCH",
    body: { name },
  });
}

/**
 * Delete a workshop level by ID.
 */
export async function deleteLevel(id: string): Promise<void> {
  return apiClient<void>(`/workshop/levels/${id}`, { method: "DELETE" });
}
