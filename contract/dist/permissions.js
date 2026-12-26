"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminAbility = adminAbility;
const ability_1 = require("@casl/ability");
function adminAbility(role) {
    const operations = [
        "Article",
        "Navigation",
        "Dashboard",
        "User",
        "Region",
        "Merchant",
        "Billing",
    ];
    if (role === "super_admin")
        operations.push("Staff", "Language");
    return new ability_1.Ability(role === "super_admin" || role === "admin"
        ? [
            { action: ["read", "write"], subject: operations },
            { action: "read", subject: "Language" },
        ]
        : role === "reviewer"
            ? [{ action: "read", subject: "Article" }]
            : []);
}
