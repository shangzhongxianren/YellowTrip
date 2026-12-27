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
  | "StaffProfile"
  | "Staff"
  | "Chat";
type Action = "read" | "write";
export function adminAbility(role?: Role) {
  const operations: Resource[] = [
    "StaffProfile",
    "Chat",
    "Language",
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
  if (role === "super_admin") operations.push("Staff");
  return new Ability<[Action, Resource]>(
    role === "super_admin" || role === "admin"
      ? [
          { action: ["read", "write"], subject: operations },
          { action: "read", subject: ["Staff", "Language", "LanguageOptions"] },
        ]
      : role === "support"
        ? [
            { action: "read", subject: ["Session", "Chat"] },
            { action: "write", subject: "Chat" },
          ]
        : role === "merchant"
          ? [
              {
                action: "read",
                subject: ["Chat", "Session", "Store", "LanguageOptions"],
              },
              { action: "write", subject: ["Chat", "Store", "Media"] },
            ]
          : role === "reviewer"
            ? [{ action: "read", subject: ["Article", "Session"] }]
            : [],
  );
}
