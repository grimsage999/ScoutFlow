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

// Creator Lists table
export const creatorLists = pgTable("creator_lists", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color"),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// List-Creator junction table
export const listCreators = pgTable("list_creators", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  listId: varchar("list_id").notNull().references(() => creatorLists.id, { onDelete: "cascade" }),
  creatorId: varchar("creator_id").notNull().references(() => creators.id, { onDelete: "cascade" }),
  position: integer("position").default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Tags table
export const tags = pgTable("tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  color: text("color").notNull(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Creator-Tag junction table
export const creatorTags = pgTable("creator_tags", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  creatorId: varchar("creator_id").notNull().references(() => creators.id, { onDelete: "cascade" }),
  tagId: varchar("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Webhook Endpoints table
export const webhookEndpoints = pgTable("webhook_endpoints", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  url: text("url").notNull(),
  events: jsonb("events").$type<string[]>().default([]),
  secret: text("secret"),
  active: integer("active").notNull().default(1),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Webhook Deliveries table (for tracking)
export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  webhookId: varchar("webhook_id").notNull().references(() => webhookEndpoints.id, { onDelete: "cascade" }),
  event: text("event").notNull(),
  payload: jsonb("payload").$type<Record<string, any>>(),
  response: text("response"),
  statusCode: integer("status_code"),
  success: integer("success").notNull().default(0),
  attempts: integer("attempts").notNull().default(1),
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

export const creatorListsRelations = relations(creatorLists, ({ one, many }) => ({
  user: one(users, {
    fields: [creatorLists.userId],
    references: [users.id],
  }),
  listCreators: many(listCreators),
}));

export const listCreatorsRelations = relations(listCreators, ({ one }) => ({
  list: one(creatorLists, {
    fields: [listCreators.listId],
    references: [creatorLists.id],
  }),
  creator: one(creators, {
    fields: [listCreators.creatorId],
    references: [creators.id],
  }),
}));

export const tagsRelations = relations(tags, ({ one, many }) => ({
  user: one(users, {
    fields: [tags.userId],
    references: [users.id],
  }),
  creatorTags: many(creatorTags),
}));

export const creatorTagsRelations = relations(creatorTags, ({ one }) => ({
  creator: one(creators, {
    fields: [creatorTags.creatorId],
    references: [creators.id],
  }),
  tag: one(tags, {
    fields: [creatorTags.tagId],
    references: [tags.id],
  }),
}));

export const webhookEndpointsRelations = relations(webhookEndpoints, ({ one, many }) => ({
  user: one(users, {
    fields: [webhookEndpoints.userId],
    references: [users.id],
  }),
  deliveries: many(webhookDeliveries),
}));

export const webhookDeliveriesRelations = relations(webhookDeliveries, ({ one }) => ({
  webhook: one(webhookEndpoints, {
    fields: [webhookDeliveries.webhookId],
    references: [webhookEndpoints.id],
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

export const insertCreatorListSchema = createInsertSchema(creatorLists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertListCreatorSchema = createInsertSchema(listCreators).omit({
  id: true,
  createdAt: true,
});

export const insertTagSchema = createInsertSchema(tags).omit({
  id: true,
  createdAt: true,
});

export const insertCreatorTagSchema = createInsertSchema(creatorTags).omit({
  id: true,
  createdAt: true,
});

export const insertWebhookEndpointSchema = createInsertSchema(webhookEndpoints).omit({
  id: true,
  createdAt: true,
});

export const insertWebhookDeliverySchema = createInsertSchema(webhookDeliveries).omit({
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

export type CreatorList = typeof creatorLists.$inferSelect;
export type InsertCreatorList = z.infer<typeof insertCreatorListSchema>;

export type ListCreator = typeof listCreators.$inferSelect;
export type InsertListCreator = z.infer<typeof insertListCreatorSchema>;

export type Tag = typeof tags.$inferSelect;
export type InsertTag = z.infer<typeof insertTagSchema>;

export type CreatorTag = typeof creatorTags.$inferSelect;
export type InsertCreatorTag = z.infer<typeof insertCreatorTagSchema>;

export type WebhookEndpoint = typeof webhookEndpoints.$inferSelect;
export type InsertWebhookEndpoint = z.infer<typeof insertWebhookEndpointSchema>;

export type WebhookDelivery = typeof webhookDeliveries.$inferSelect;
export type InsertWebhookDelivery = z.infer<typeof insertWebhookDeliverySchema>;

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
