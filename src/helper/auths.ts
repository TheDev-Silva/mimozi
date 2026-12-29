export type UserRole = "ADMIN" | "CUSTOMER" | null;

export interface HeaderSessionUser {
  isAuthenticated: boolean;
  role: UserRole;
  name?: string | null;
}

export function normalizeRole(role?: string | null): UserRole {
  if (!role) return null;
  const upper = role.toUpperCase();
  if (upper === "ADMIN") return "ADMIN";
  return "CUSTOMER";
}
