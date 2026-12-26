import {
  pgSchema,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";
export const trip = pgSchema("trip");
export const profiles = trip.table("profiles", {
  id: uuid().primaryKey(),
  nickname: text().notNull(),
  avatar: integer(),
  avatarUrl: text("avatar_url"),
  enabled: boolean().notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
export const merchantAccess = trip
  .view("merchant_access", {
    userId: uuid("user_id").notNull(),
    shopId: text("shop_id").notNull(),
  })
  .existing();
export const staffAccess = trip
  .view("staff_access", {
    name: text().notNull(),
    role: text().notNull(),
    userId: uuid("user_id").notNull(),
    enabled: boolean().notNull(),
  })
  .existing();

export const regions = trip.table("regions", {
  id: text().primaryKey(),
  cityId: text("city_id").notNull(),
  country: text().notNull(),
  city: text().notNull(),
  name: text().notNull(),
});
export const shops = trip.table("shops", {
  id: text().primaryKey(),
  region: text().notNull(),
  name: text().notNull(),
  category: text().notNull(),
  address: text().notNull(),
  active: boolean().notNull(),
  balanceMinor: integer("balance_minor").notNull().default(0),
  lockedMinor: integer("locked_minor").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
