import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** A person with an account. Columns after `updatedAt` come from plugins. */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  // #if twofactor
  // Two-factor plugin
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  // #endif
  // Admin plugin
  role: text("role"),
  banned: boolean("banned").default(false),
  banReason: text("ban_reason"),
  banExpires: timestamp("ban_expires"),
  // #if stripe
  // Stripe plugin
  stripeCustomerId: text("stripe_customer_id"),
  // #endif
});
