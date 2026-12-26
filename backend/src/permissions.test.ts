import { test } from "node:test";
import assert from "node:assert/strict";
import { routes } from "@yellow-trip/contract/routes";
import { adminAbility } from "@yellow-trip/contract/permissions";
import { allowsRequest } from "./permissions.ts";

test("every admin endpoint requires an explicit grant", () => {
  const endpoints = routes.filter((r) => r.path.startsWith("/api/v1/admin/"));
  assert.ok(endpoints.length);
  for (const role of [undefined, "reviewer", "admin", "super_admin"] as const) {
    const ability = adminAbility(role);
    for (const route of endpoints) {
      const method = route.method.toUpperCase();
      const allowed =
        role === "super_admin" ||
        (role === "admin" &&
          route.path !== "/api/v1/admin/staff" &&
          (method === "GET" || route.path !== "/api/v1/admin/languages")) ||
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
