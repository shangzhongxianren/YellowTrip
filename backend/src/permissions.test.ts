import { test } from "node:test";
import assert from "node:assert/strict";
import { routes } from "@yellow-trip/contract/routes";
import { adminAbility } from "@yellow-trip/contract/permissions";
import { allowsRequest } from "./permissions.ts";

test("every admin endpoint requires an explicit grant", () => {
  const endpoints = routes.filter((r) => r.path.startsWith("/api/v1/admin/"));
  assert.ok(endpoints.length);
  for (const role of [
    undefined,
    "support",
    "merchant",
    "reviewer",
    "admin",
    "super_admin",
  ] as const) {
    const ability = adminAbility(role);
    if (role === "merchant") {
      assert.equal(ability.can("read", "Language"), false);
      assert.equal(ability.can("read", "LanguageOptions"), true);
    }
    for (const route of endpoints) {
      const method = route.method.toUpperCase();
      const allowed =
        role === "super_admin" ||
        (role === "support" &&
          (route.path === "/api/v1/admin/chats" ||
            route.path === "/api/v1/admin/data")) ||
        (role === "merchant" &&
          [
            "GET /api/v1/admin/data",
            "GET /api/v1/admin/chats",
            "POST /api/v1/admin/chats",
            "GET /api/v1/admin/store",
            "PUT /api/v1/admin/store",
            "POST /api/v1/admin/translate-product",
            "GET /api/v1/admin/languages",
            "POST /api/v1/admin/media",
          ].includes(method + " " + route.path)) ||
        (role === "admin" &&
          (route.path !== "/api/v1/admin/staff" || method !== "POST")) ||
        (role === "reviewer" &&
          method === "GET" &&
          ["/api/v1/admin/data", "/api/v1/admin/translations"].includes(
            route.path,
          ));
      assert.equal(
        allowsRequest(ability, method, route.path),
        allowed,
        role + " " + method + " " + route.path,
      );
    }
    assert.equal(allowsRequest(ability, "DELETE", "/api/v1/admin/data"), false);
    assert.equal(allowsRequest(ability, "GET", "/api/v1/admin/unknown"), false);
  }
});
