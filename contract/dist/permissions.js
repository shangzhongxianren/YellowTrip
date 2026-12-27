"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminAbility = adminAbility;
const ability_1 = require("@casl/ability");
function adminAbility(role) {
    const operations = [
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
    if (role === "super_admin")
        operations.push("Staff");
    return new ability_1.Ability(role === "super_admin" || role === "admin"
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
                    : []);
}
