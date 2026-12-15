import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

import { user } from "./user";

/** A signed-in session, one per device or browser. */
export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Set when an admin impersonates the user (admin plugin).
    impersonatedBy: text("impersonated_by"),
    // #if org
    // The organization the user is working in (organization plugin).
    activeOrganizationId: text("active_organization_id"),
    // #endif
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);
