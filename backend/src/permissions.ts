import type { adminAbility, Resource } from "@yellow-trip/contract/permissions";

const endpoints = new Map<string, Resource>([
  ["GET /api/v1/admin/chats", "Chat"],
  ["POST /api/v1/admin/chats", "Chat"],
  ["PUT /api/v1/admin/store-binding", "Merchant"],
  ["PUT /api/v1/admin/profile", "Self"],
  ["GET /api/v1/admin/store", "Store"],
  ["PUT /api/v1/admin/store", "Store"],
  ["POST /api/v1/admin/translate-product", "Store"],
  ["GET /api/v1/admin/midroll", "Navigation"],
  ["PUT /api/v1/admin/midroll", "Navigation"],
  ["GET /api/v1/admin/video", "Navigation"],
  ["POST /api/v1/admin/video", "Navigation"],
  ["GET /api/v1/admin/mine-ad", "Navigation"],
  ["PUT /api/v1/admin/mine-ad", "Navigation"],
  ["GET /api/v1/admin/home-banner", "Navigation"],
  ["PUT /api/v1/admin/home-banner", "Navigation"],
  ["GET /api/v1/admin/launch-ad", "Navigation"],
  ["PUT /api/v1/admin/launch-ad", "Navigation"],
  ["GET /api/v1/admin/navigation", "Navigation"],
  ["PUT /api/v1/admin/navigation", "Navigation"],
  ["DELETE /api/v1/admin/navigation", "Navigation"],
  ["GET /api/v1/admin/languages", "LanguageOptions"],
  ["POST /api/v1/admin/languages", "Language"],
  ["DELETE /api/v1/admin/languages", "Language"],
  ["POST /api/v1/admin/translate-place", "Region"],
  ["GET /api/v1/admin/translations", "Article"],
  ["POST /api/v1/admin/translations", "Article"],
  ["PUT /api/v1/admin/translations", "Article"],
  ["GET /api/v1/admin/data", "Session"],
  ["PUT /api/v1/admin/articles", "Article"],
  ["POST /api/v1/admin/video-part", "Article"],
  ["POST /api/v1/admin/media", "Media"],
  ["GET /api/v1/admin/users", "User"],
  ["GET /api/v1/admin/activity", "User"],
  ["PUT /api/v1/admin/moderation", "User"],
  ["GET /api/v1/admin/regions", "Region"],
  ["POST /api/v1/admin/regions", "Region"],
  ["PUT /api/v1/admin/regions", "Region"],
  ["DELETE /api/v1/admin/regions", "Region"],
  ["PUT /api/v1/admin/shops", "Merchant"],
  ["POST /api/v1/admin/credits", "Billing"],
  ["POST /api/v1/admin/campaigns", "Billing"],
  ["GET /api/v1/admin/staff", "Staff"],
  ["PUT /api/v1/admin/staff", "StaffProfile"],
  ["POST /api/v1/admin/staff", "Staff"],
]);

export function allowsRequest(
  ability: ReturnType<typeof adminAbility>,
  method: string,
  path: string,
) {
  const resource = endpoints.get(method + " " + path);
  return (
    !!resource && ability.can(method === "GET" ? "read" : "write", resource)
  );
}
