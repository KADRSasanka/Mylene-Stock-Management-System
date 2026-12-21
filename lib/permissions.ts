// Pure rules, safe to import in both server and client code.
export type Role = "ADMIN" | "MANAGER" | "OFFICER" | "CASHIER" | "USER";
export type Section =
  | "stock"
  | "suppliers"
  | "items"
  | "receiving"
  | "sales"
  | "budget"
  | "staff";

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  OFFICER: "Officer",
  CASHIER: "Cashier",
  USER: "User",
};

// Tabs each role can open. The first one is where they land after sign-in.
const ACCESS: Record<Role, Section[]> = {
  ADMIN: ["stock", "suppliers", "items", "receiving", "sales", "budget","staff"],
  MANAGER: ["stock", "suppliers", "items", "receiving", "sales"],
  OFFICER: ["stock", "receiving", "sales"],
  CASHIER: ["sales"],
  USER: ["stock"],
};

// Can revoke a sale on their own
export const REVOKE_DIRECT_ROLES: Role[] = ["ADMIN", "MANAGER", "OFFICER"];
// Whose email + password can authorize a revoke for someone else
export const OVERRIDE_ROLES: Role[] = ["ADMIN"];

export const canAccess = (role: Role | null | undefined, s: Section) =>
  !!role && ACCESS[role].includes(s);

export const canUseSizeChart = (role: Role | null | undefined) =>
  !!role && role !== "CASHIER";

export const homeFor = (role: Role | null | undefined) =>
  role ? `/${ACCESS[role][0]}` : "/";