import { apiClient } from "@/lib/api-client";
import type { EnrollmentStats, PaymentStats, UserStats, WorkshopStats } from "@/types";

// ═══════════════════════════════════════════════════════════════════════
// STATS SERVICES (admin only)
// ═══════════════════════════════════════════════════════════════════════

/**
 * Fetch enrollment-related statistics (admin).
 */
export async function getEnrollmentStats(): Promise<EnrollmentStats> {
  return apiClient<EnrollmentStats>("/stats/enrollment");
}

/**
 * Fetch payment-related statistics (admin).
 */
export async function getPaymentStats(): Promise<PaymentStats> {
  return apiClient<PaymentStats>("/stats/payment");
}

/**
 * Fetch user-related statistics (admin).
 */
export async function getUserStats(): Promise<UserStats> {
  return apiClient<UserStats>("/stats/users");
}

/**
 * Fetch workshop-related statistics (admin).
 */
export async function getWorkshopStats(): Promise<WorkshopStats> {
  return apiClient<WorkshopStats>("/stats/workshops");
}

// ═══════════════════════════════════════════════════════════════════════
// DASHBOARD SERVICES
// ═══════════════════════════════════════════════════════════════════════

/**
 * Fetch consolidated admin dashboard stats (replaces 7 separate API calls).
 */
export async function fetchAdminDashboard(): Promise<{
  users: {
    totalUsers: number;
    newUsersInLastSevenDays: number;
    usersByRole: { _id: string; count: number }[];
  };
  workshops: {
    totalWorkshop: number;
    totalWorkshopByCategory: { _id: string; count: number }[];
  };
  enrollments: {
    totalEnrollment: number;
    enrollmentsLastSevenDays: number;
  };
  payments: {
    totalPayment: number;
    totalRevenue: { _id: null; totalRevenue: number }[];
  };
  trends: {
    enrollmentTrends: { _id: { year: number; month: number }; count: number }[];
    revenueTrends: { _id: { year: number; month: number }; revenue: number }[];
    userTrends: { _id: { year: number; month: number }; count: number }[];
    dailyEnrollments: { _id: { year: number; month: number; day: number }; count: number }[];
  };
}> {
  return apiClient("/stats/dashboard");
}
