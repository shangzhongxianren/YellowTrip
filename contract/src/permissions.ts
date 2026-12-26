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
  | "Store"
  | "Session"
  | "Media"
  | "Self"
  | "Navigation"
  | "LanguageOptions"
  | "Language"
  | "Staff";
type Action = "read" | "write";
export function adminAbility(role?: Role) {
  const operations: Resource[] = [
    "Article",
    "Store",
    "Session",
    "Media",
    "Self",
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
          { action: "read", subject: ["Language", "LanguageOptions"] },
        ]
      : role === "merchant"
        ? [
            {
              action: "read",
              subject: ["Session", "Store", "LanguageOptions"],
            },
            { action: "write", subject: ["Store", "Media"] },
          ]
        : role === "reviewer"
          ? [{ action: "read", subject: ["Article", "Session"] }]
          : [],
  );
}
