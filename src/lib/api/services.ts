// Barrel re-export: domain modules live alongside this file.
// Existing imports from "@/lib/api/services" keep working; new code
// may import from the domain module directly for tighter tree-shaking.
export * from "./shared";
export * from "./auth";
export * from "./users";
export * from "./workshops";
export * from "./categories";
export * from "./enrollments";
export * from "./payments";
export * from "./otp";
export * from "./stats";
export * from "./audit";
export * from "./reviews";
export * from "./contact";
