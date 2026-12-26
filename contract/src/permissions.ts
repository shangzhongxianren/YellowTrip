import { Ability } from "@casl/ability";
import type { AdminSnapshot } from "./schemas";

type Role = AdminSnapshot["operator"]["role"];
export type Resource =
  | "Article"
  | "Dashboard"
  | "User"
  | "Region"
  | "Merchant"
  | "Billing"
  | "Navigation"
  | "Language"
  | "Staff";
type Action = "read" | "write";
export function adminAbility(role?: Role) {
  const operations: Resource[] = [
    "Article",
    "Navigation",
    "Dashboard",
    "User",
    "Region",
    "Merchant",
    "Billing",
  ];
  if (role === "super_admin") operations.push("Staff", "Language");
  return new Ability<[Action, Resource]>(
    role === "super_admin" || role === "admin"
      ? [
          { action: ["read", "write"], subject: operations },
          { action: "read", subject: "Language" },
        ]
      : role === "reviewer"
        ? [{ action: "read", subject: "Article" }]
        : [],
  );
}
