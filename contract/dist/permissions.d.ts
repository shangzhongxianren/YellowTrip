import { Ability } from "@casl/ability";
import type { AdminSnapshot } from "./schemas";
type Role = AdminSnapshot["operator"]["role"];
export type Resource = "Article" | "Dashboard" | "User" | "Region" | "Merchant" | "Billing" | "Store" | "Session" | "Media" | "Self" | "Navigation" | "LanguageOptions" | "Language" | "StaffProfile" | "Staff" | "Chat";
type Action = "read" | "write";
export declare function adminAbility(role?: Role): Ability<[Action, Resource], unknown, import("@casl/ability").DefaultSubject>;
export {};
