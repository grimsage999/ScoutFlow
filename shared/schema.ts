import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const platformEnum = pgEnum("platform", ["YOUTUBE", "TWITCH", "TIKTOK", "INSTAGRAM"]);
export const tierEnum = pgEnum("tier", ["S", "A", "B", "C", "D"]);
export const searchStatusEnum = pgEnum("search_status", ["PENDING", "PROCESSING", "COMPLETED", "FAILED"]);
export const campaignStatusEnum = pgEnum("campaign_status", ["DRAFT", "ACTIVE", "PAUSED", "COMPLETED"]);
export const outreachStatusEnum = pgEnum("outreach_status", ["IDENTIFIED", "CONTACTED", "RESPONDED", "SIGNED", "REJECTED"]);
export const offerTypeEnum = pgEnum("offer_type", ["CPV", "CPM"]);

// Users table (existing)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

// Creators table
export const creators = pgTable("creators", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  platform: platformEnum("platform").notNull(),
  platformId: text("platform_id").notNull(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatar: text("avatar"),
  bio: text("bio"),
  followers: integer("followers").notNull().default(0),
  engagementRate: decimal("engagement_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  averageViews: integer("average_views").default(0),
  totalVideos: integer("total_videos").default(0),
  country: text("country"),
  language: text("language"),
  contactEmail: text("contact_email"),
  totalScore: integer("total_score").notNull().default(0),
  tier: tierEnum("tier").notNull().default("D"),
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Scores breakdown table
export const scores = pgTable("scores", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  creatorId: varchar("creator_id").notNull().references(() => creators.id, { onDelete: "cascade" }),
  reachScore: integer("reach_score").notNull().default(0),
  engagementScore: integer("engagement_score").notNull().default(0),
  contentScore: integer("content_score").notNull().default(0),
  authenticityScore: integer("authenticity_score").notNull().default(0),
  redFlags: jsonb("red_flags").$type<string[]>().default([]),
  details: jsonb("details").$type<Record<string, any>>().default({}),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Searches table
export const searches = pgTable("searches", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  keywords: jsonb("keywords").$type<string[]>().notNull(),
  platforms: jsonb("platforms").$type<string[]>().notNull(),
  filters: jsonb("filters").$type<{
    minFollowers?: number;
    maxFollowers?: number;
    minEngagementRate?: number;
    language?: string;
    country?: string;
    targetGame?: string;
  }>().default({}),
  status: searchStatusEnum("status").notNull().default("PENDING"),
  creatorsFound: integer("creators_found").default(0),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Search-Creator junction table
export const searchCreators = pgTable("search_creators", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  searchId: varchar("search_id").notNull().references(() => searches.id, { onDelete: "cascade" }),
  creatorId: varchar("creator_id").notNull().references(() => creators.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Campaigns table
export const campaigns = pgTable("campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  game: text("game").notNull(),
  budget: decimal("budget", { precision: 10, scale: 2 }).notNull(),
  status: campaignStatusEnum("status").notNull().default("DRAFT"),
  targetPlatforms: jsonb("target_platforms").$type<string[]>().default([]),
  goals: text("goals"),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Campaign-Creator junction table (outreach pipeline)
export const campaignCreators = pgTable("campaign_creators", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").notNull().references(() => campaigns.id, { onDelete: "cascade" }),
  creatorId: varchar("creator_id").notNull().references(() => creators.id, { onDelete: "cascade" }),
  status: outreachStatusEnum("status").notNull().default("IDENTIFIED"),
  notes: text("notes"),
  contactedAt: timestamp("contacted_at"),
  respondedAt: timestamp("responded_at"),
  signedAt: timestamp("signed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Offers table
export const offers = pgTable("offers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  creatorId: varchar("creator_id").notNull().references(() => creators.id, { onDelete: "cascade" }),
  campaignId: varchar("campaign_id").references(() => campaigns.id, { onDelete: "cascade" }),
  type: offerTypeEnum("type").notNull().default("CPV"),
  budget: decimal("budget", { precision: 10, scale: 2 }).notNull(),
  estimatedReach: integer("estimated_reach").notNull(),
  conservative: jsonb("conservative").$type<{ roi: number; views: number; cost: number }>(),
  realistic: jsonb("realistic").$type<{ roi: number; views: number; cost: number }>(),
  optimistic: jsonb("optimistic").$type<{ roi: number; views: number; cost: number }>(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Relations
export const creatorsRelations = relations(creators, ({ one, many }) => ({
  score: one(scores, {
    fields: [creators.id],
    references: [scores.creatorId],
  }),
  searchCreators: many(searchCreators),
  campaignCreators: many(campaignCreators),
  offers: many(offers),
}));

export const scoresRelations = relations(scores, ({ one }) => ({
  creator: one(creators, {
    fields: [scores.creatorId],
    references: [creators.id],
  }),
}));

export const searchesRelations = relations(searches, ({ one, many }) => ({
  user: one(users, {
    fields: [searches.userId],
    references: [users.id],
  }),
  searchCreators: many(searchCreators),
}));

export const searchCreatorsRelations = relations(searchCreators, ({ one }) => ({
  search: one(searches, {
    fields: [searchCreators.searchId],
    references: [searches.id],
  }),
  creator: one(creators, {
    fields: [searchCreators.creatorId],
    references: [creators.id],
  }),
}));

export const campaignsRelations = relations(campaigns, ({ one, many }) => ({
  user: one(users, {
    fields: [campaigns.userId],
    references: [users.id],
  }),
  campaignCreators: many(campaignCreators),
  offers: many(offers),
}));

export const campaignCreatorsRelations = relations(campaignCreators, ({ one }) => ({
  campaign: one(campaigns, {
    fields: [campaignCreators.campaignId],
    references: [campaigns.id],
  }),
  creator: one(creators, {
    fields: [campaignCreators.creatorId],
    references: [creators.id],
  }),
}));

export const offersRelations = relations(offers, ({ one }) => ({
  creator: one(creators, {
    fields: [offers.creatorId],
    references: [creators.id],
  }),
  campaign: one(campaigns, {
    fields: [offers.campaignId],
    references: [campaigns.id],
  }),
}));

// Zod Schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertCreatorSchema = createInsertSchema(creators).omit({
  id: true,
  createdAt: true,
  lastUpdated: true,
});

export const insertScoreSchema = createInsertSchema(scores).omit({
  id: true,
  createdAt: true,
});

export const insertSearchSchema = createInsertSchema(searches).omit({
  id: true,
  createdAt: true,
  creatorsFound: true,
}).extend({
  keywords: z.array(z.string()).min(1, "At least one keyword required"),
  platforms: z.array(z.enum(["YOUTUBE", "TWITCH", "TIKTOK", "INSTAGRAM"])).min(1, "At least one platform required"),
});

export const insertCampaignSchema = createInsertSchema(campaigns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCampaignCreatorSchema = createInsertSchema(campaignCreators).omit({
  id: true,
  createdAt: true,
});

export const insertOfferSchema = createInsertSchema(offers).omit({
  id: true,
  createdAt: true,
});

// TypeScript Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Creator = typeof creators.$inferSelect;
export type InsertCreator = z.infer<typeof insertCreatorSchema>;

export type Score = typeof scores.$inferSelect;
export type InsertScore = z.infer<typeof insertScoreSchema>;

export type Search = typeof searches.$inferSelect;
export type InsertSearch = z.infer<typeof insertSearchSchema>;

export type SearchCreator = typeof searchCreators.$inferSelect;

export type Campaign = typeof campaigns.$inferSelect;
export type InsertCampaign = z.infer<typeof insertCampaignSchema>;

export type CampaignCreator = typeof campaignCreators.$inferSelect;
export type InsertCampaignCreator = z.infer<typeof insertCampaignCreatorSchema>;

export type Offer = typeof offers.$inferSelect;
export type InsertOffer = z.infer<typeof insertOfferSchema>;

// Tier color mapping
export const TIER_COLORS = {
  S: "271 81% 66%", // Purple
  A: "217 91% 70%", // Blue
  B: "142 71% 55%", // Green
  C: "38 92% 60%", // Yellow
  D: "0 84% 70%", // Red
} as const;

export const PLATFORM_COLORS = {
  YOUTUBE: "#FF0000",
  TWITCH: "#9146FF",
  TIKTOK: "#000000",
  INSTAGRAM: "#E4405F",
} as const;
