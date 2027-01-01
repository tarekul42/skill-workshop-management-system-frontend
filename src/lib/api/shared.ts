import type { IUser, PaginationMeta } from "@/types";

// ─── Shared parameter types ─────────────────────────────────────────

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface FetchWorkshopsParams extends PaginationParams {
  searchTerm?: string;
  category?: string;
  level?: string;
  sort?: string;
}

export interface FetchUsersParams extends PaginationParams {
  searchTerm?: string;
}

export interface FetchAuditLogsParams extends PaginationParams {
  collectionName?: string;
  action?: string;
  performedBy?: string;
  documentId?: string;
  startDate?: string;
  endDate?: string;
}

// ─── Response helpers ───────────────────────────────────────────────

export interface PaginatedData<T> {
  data: T;
  meta: PaginationMeta;
}

// ─── Auth response types ────────────────────────────────────────────

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: IUser;
}

export interface PaymentInitResponse {
  paymentUrl: string;
  transactionId: string;
}
