import { db } from "./db";
import { 
  creators, 
  searches, 
  searchCreators, 
  campaigns, 
  campaignCreators, 
  scores, 
  offers,
  creatorLists,
  listCreators,
  tags,
  creatorTags,
  webhookEndpoints,
  webhookDeliveries,
  type Creator,
  type InsertCreator,
  type Search,
  type InsertSearch,
  type Campaign,
  type InsertCampaign,
  type CampaignCreator,
  type InsertCampaignCreator,
  type Score,
  type InsertScore,
  type Offer,
  type InsertOffer,
  type CreatorList,
  type InsertCreatorList,
  type Tag,
  type InsertTag,
  type WebhookEndpoint,
  type InsertWebhookEndpoint,
} from "@shared/schema";
import { eq, desc, and, sql, inArray } from "drizzle-orm";

export interface IStorage {
  // Creators
  getCreators(filters?: { tier?: string; platform?: string; limit?: number }): Promise<Creator[]>;
  getCreatorById(id: string): Promise<Creator | undefined>;
  createCreator(creator: InsertCreator): Promise<Creator>;
  
  // Searches
  getSearches(userId?: string, limit?: number): Promise<Search[]>;
  getSearchById(id: string): Promise<Search | undefined>;
  createSearch(search: InsertSearch): Promise<Search>;
  updateSearchStatus(id: string, status: string, creatorsFound?: number): Promise<void>;
  getSearchCreators(searchId: string, filters?: { tier?: string; platform?: string; sort?: string }): Promise<Creator[]>;
  addCreatorToSearch(searchId: string, creatorId: string): Promise<void>;
  
  // Campaigns
  getCampaigns(filters?: { status?: string; userId?: string }): Promise<Campaign[]>;
  getCampaignById(id: string): Promise<Campaign | undefined>;
  createCampaign(campaign: InsertCampaign): Promise<Campaign>;
  updateCampaign(id: string, updates: Partial<InsertCampaign>): Promise<Campaign>;
  getCampaignCreators(campaignId: string): Promise<(Creator & { campaignCreator: CampaignCreator })[]>;
  addCreatorToCampaign(data: InsertCampaignCreator): Promise<void>;
  updateCampaignCreatorStatus(campaignId: string, creatorId: string, status: string): Promise<void>;
  
  // Scores
  getScoreByCreatorId(creatorId: string): Promise<Score | undefined>;
  createScore(score: InsertScore): Promise<Score>;
  
  // Offers
  createOffer(offer: InsertOffer): Promise<Offer>;
  
  // Analytics
  getAnalyticsOverview(): Promise<{
    totalCreators: number;
    activeCampaigns: number;
    conversionRate: number;
    totalROI: number;
  }>;
  getTierDistribution(): Promise<Array<{ name: string; value: number }>>;
  getOutreachFunnel(): Promise<Array<{ stage: string; count: number }>>;
  
  // Creator Lists
  getCreatorLists(userId?: string): Promise<CreatorList[]>;
  getCreatorListById(id: string): Promise<CreatorList | undefined>;
  createCreatorList(list: InsertCreatorList): Promise<CreatorList>;
  updateCreatorList(id: string, updates: Partial<InsertCreatorList>): Promise<CreatorList>;
  deleteCreatorList(id: string): Promise<void>;
  getListCreators(listId: string): Promise<Creator[]>;
  addCreatorToList(listId: string, creatorId: string, position?: number): Promise<void>;
  removeCreatorFromList(listId: string, creatorId: string): Promise<void>;
  
  // Tags
  getTags(userId?: string): Promise<Tag[]>;
  createTag(tag: InsertTag): Promise<Tag>;
  deleteTag(id: string): Promise<void>;
  addTagToCreator(creatorId: string, tagId: string): Promise<void>;
  removeTagFromCreator(creatorId: string, tagId: string): Promise<void>;
  getCreatorTags(creatorId: string): Promise<Tag[]>;
  
  // Webhooks
  getWebhooks(userId?: string): Promise<WebhookEndpoint[]>;
  createWebhook(webhook: InsertWebhookEndpoint): Promise<WebhookEndpoint>;
  updateWebhook(id: string, updates: Partial<InsertWebhookEndpoint>): Promise<WebhookEndpoint>;
  deleteWebhook(id: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getCreators(filters?: { tier?: string; platform?: string; limit?: number }): Promise<Creator[]> {
    let query = db.select().from(creators);
    
    const conditions = [];
    if (filters?.tier) conditions.push(eq(creators.tier, filters.tier as any));
    if (filters?.platform) conditions.push(eq(creators.platform, filters.platform as any));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    query = query.orderBy(desc(creators.totalScore)) as any;
    
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    
    return query;
  }

  async getCreatorById(id: string): Promise<Creator | undefined> {
    const result = await db.select().from(creators).where(eq(creators.id, id));
    return result[0];
  }

  async createCreator(creator: InsertCreator): Promise<Creator> {
    const result = await db.insert(creators).values(creator).returning();
    return result[0];
  }

  async getSearches(userId?: string, limit?: number): Promise<Search[]> {
    let query = db.select().from(searches);
    
    if (userId) {
      query = query.where(eq(searches.userId, userId)) as any;
    }
    
    query = query.orderBy(desc(searches.createdAt)) as any;
    
    if (limit) {
      query = query.limit(limit) as any;
    }
    
    return query;
  }

  async getSearchById(id: string): Promise<Search | undefined> {
    const result = await db.select().from(searches).where(eq(searches.id, id));
    return result[0];
  }

  async createSearch(search: InsertSearch): Promise<Search> {
    const result = await db.insert(searches).values(search).returning();
    return result[0];
  }

  async updateSearchStatus(id: string, status: string, creatorsFound?: number): Promise<void> {
    const updates: any = { status };
    if (creatorsFound !== undefined) {
      updates.creatorsFound = creatorsFound;
    }
    await db.update(searches).set(updates).where(eq(searches.id, id));
  }

  async getSearchCreators(searchId: string, filters?: { tier?: string; platform?: string; sort?: string }): Promise<Creator[]> {
    let query = db
      .select({ creator: creators })
      .from(searchCreators)
      .innerJoin(creators, eq(searchCreators.creatorId, creators.id))
      .where(eq(searchCreators.searchId, searchId));
    
    const conditions = [eq(searchCreators.searchId, searchId)];
    if (filters?.tier) conditions.push(eq(creators.tier, filters.tier as any));
    if (filters?.platform) conditions.push(eq(creators.platform, filters.platform as any));
    
    query = query.where(and(...conditions)) as any;
    
    if (filters?.sort === "followers") {
      query = query.orderBy(desc(creators.followers)) as any;
    } else if (filters?.sort === "engagement") {
      query = query.orderBy(desc(creators.engagementRate)) as any;
    } else {
      query = query.orderBy(desc(creators.totalScore)) as any;
    }
    
    const results = await query;
    return results.map(r => r.creator);
  }

  async addCreatorToSearch(searchId: string, creatorId: string): Promise<void> {
    await db.insert(searchCreators).values({ searchId, creatorId });
  }

  async getCampaigns(filters?: { status?: string; userId?: string }): Promise<Campaign[]> {
    let query = db.select().from(campaigns);
    
    const conditions = [];
    if (filters?.status) conditions.push(eq(campaigns.status, filters.status as any));
    if (filters?.userId) conditions.push(eq(campaigns.userId, filters.userId as any));
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    return query.orderBy(desc(campaigns.createdAt)) as any;
  }

  async getCampaignById(id: string): Promise<Campaign | undefined> {
    const result = await db.select().from(campaigns).where(eq(campaigns.id, id));
    return result[0];
  }

  async createCampaign(campaign: InsertCampaign): Promise<Campaign> {
    const result = await db.insert(campaigns).values(campaign).returning();
    return result[0];
  }

  async updateCampaign(id: string, updates: Partial<InsertCampaign>): Promise<Campaign> {
    const result = await db
      .update(campaigns)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(campaigns.id, id))
      .returning();
    return result[0];
  }

  async getCampaignCreators(campaignId: string): Promise<(Creator & { campaignCreator: CampaignCreator })[]> {
    const results = await db
      .select()
      .from(campaignCreators)
      .innerJoin(creators, eq(campaignCreators.creatorId, creators.id))
      .where(eq(campaignCreators.campaignId, campaignId));
    
    return results.map(r => ({
      ...r.creators,
      campaignCreator: r.campaign_creators,
    }));
  }

  async addCreatorToCampaign(data: InsertCampaignCreator): Promise<void> {
    await db.insert(campaignCreators).values(data);
  }

  async updateCampaignCreatorStatus(campaignId: string, creatorId: string, status: string): Promise<void> {
    await db
      .update(campaignCreators)
      .set({ status: status as any })
      .where(
        and(
          eq(campaignCreators.campaignId, campaignId),
          eq(campaignCreators.creatorId, creatorId)
        )
      );
  }

  async getScoreByCreatorId(creatorId: string): Promise<Score | undefined> {
    const result = await db.select().from(scores).where(eq(scores.creatorId, creatorId));
    return result[0];
  }

  async createScore(score: InsertScore): Promise<Score> {
    const result = await db.insert(scores).values(score).returning();
    return result[0];
  }

  async createOffer(offer: InsertOffer): Promise<Offer> {
    const result = await db.insert(offers).values(offer).returning();
    return result[0];
  }

  async getAnalyticsOverview(): Promise<{
    totalCreators: number;
    activeCampaigns: number;
    conversionRate: number;
    totalROI: number;
  }> {
    const [creatorsCount] = await db.select({ count: sql<number>`count(*)` }).from(creators);
    const [activeCampaignsCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(campaigns)
      .where(eq(campaigns.status, "ACTIVE"));
    
    return {
      totalCreators: Number(creatorsCount.count) || 0,
      activeCampaigns: Number(activeCampaignsCount.count) || 0,
      conversionRate: 15.8,
      totalROI: 45000,
    };
  }

  async getTierDistribution(): Promise<Array<{ name: string; value: number }>> {
    const results = await db
      .select({
        tier: creators.tier,
        count: sql<number>`count(*)`,
      })
      .from(creators)
      .groupBy(creators.tier);
    
    return results.map(r => ({
      name: r.tier,
      value: Number(r.count),
    }));
  }

  async getOutreachFunnel(): Promise<Array<{ stage: string; count: number }>> {
    const results = await db
      .select({
        status: campaignCreators.status,
        count: sql<number>`count(*)`,
      })
      .from(campaignCreators)
      .groupBy(campaignCreators.status);
    
    return results.map(r => ({
      stage: r.status,
      count: Number(r.count),
    }));
  }

  // Creator Lists
  async getCreatorLists(userId?: string): Promise<CreatorList[]> {
    let query = db.select().from(creatorLists);
    
    if (userId) {
      query = query.where(eq(creatorLists.userId, userId)) as any;
    }
    
    return query.orderBy(desc(creatorLists.createdAt));
  }

  async getCreatorListById(id: string): Promise<CreatorList | undefined> {
    const result = await db.select().from(creatorLists).where(eq(creatorLists.id, id));
    return result[0];
  }

  async createCreatorList(list: InsertCreatorList): Promise<CreatorList> {
    const result = await db.insert(creatorLists).values(list).returning();
    return result[0];
  }

  async updateCreatorList(id: string, updates: Partial<InsertCreatorList>): Promise<CreatorList> {
    const result = await db
      .update(creatorLists)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(creatorLists.id, id))
      .returning();
    return result[0];
  }

  async deleteCreatorList(id: string): Promise<void> {
    await db.delete(creatorLists).where(eq(creatorLists.id, id));
  }

  async getListCreators(listId: string): Promise<Creator[]> {
    const results = await db
      .select({
        creators: creators,
      })
      .from(listCreators)
      .innerJoin(creators, eq(listCreators.creatorId, creators.id))
      .where(eq(listCreators.listId, listId))
      .orderBy(listCreators.position);
    
    return results.map(r => r.creators);
  }

  async addCreatorToList(listId: string, creatorId: string, position: number = 0): Promise<void> {
    await db.insert(listCreators).values({
      listId,
      creatorId,
      position,
    });
  }

  async removeCreatorFromList(listId: string, creatorId: string): Promise<void> {
    await db
      .delete(listCreators)
      .where(
        and(
          eq(listCreators.listId, listId),
          eq(listCreators.creatorId, creatorId)
        )
      );
  }

  // Tags
  async getTags(userId?: string): Promise<Tag[]> {
    let query = db.select().from(tags);
    
    if (userId) {
      query = query.where(eq(tags.userId, userId)) as any;
    }
    
    return query.orderBy(desc(tags.createdAt));
  }

  async createTag(tag: InsertTag): Promise<Tag> {
    const result = await db.insert(tags).values(tag).returning();
    return result[0];
  }

  async deleteTag(id: string): Promise<void> {
    await db.delete(tags).where(eq(tags.id, id));
  }

  async addTagToCreator(creatorId: string, tagId: string): Promise<void> {
    await db.insert(creatorTags).values({
      creatorId,
      tagId,
    });
  }

  async removeTagFromCreator(creatorId: string, tagId: string): Promise<void> {
    await db
      .delete(creatorTags)
      .where(
        and(
          eq(creatorTags.creatorId, creatorId),
          eq(creatorTags.tagId, tagId)
        )
      );
  }

  async getCreatorTags(creatorId: string): Promise<Tag[]> {
    const results = await db
      .select({
        tags: tags,
      })
      .from(creatorTags)
      .innerJoin(tags, eq(creatorTags.tagId, tags.id))
      .where(eq(creatorTags.creatorId, creatorId));
    
    return results.map(r => r.tags);
  }

  // Webhooks
  async getWebhooks(userId?: string): Promise<WebhookEndpoint[]> {
    let query = db.select().from(webhookEndpoints);
    
    if (userId) {
      query = query.where(eq(webhookEndpoints.userId, userId)) as any;
    }
    
    return query.orderBy(desc(webhookEndpoints.createdAt));
  }

  async createWebhook(webhook: InsertWebhookEndpoint): Promise<WebhookEndpoint> {
    const result = await db.insert(webhookEndpoints).values(webhook).returning();
    return result[0];
  }

  async updateWebhook(id: string, updates: Partial<InsertWebhookEndpoint>): Promise<WebhookEndpoint> {
    const result = await db
      .update(webhookEndpoints)
      .set(updates)
      .where(eq(webhookEndpoints.id, id))
      .returning();
    return result[0];
  }

  async deleteWebhook(id: string): Promise<void> {
    await db.delete(webhookEndpoints).where(eq(webhookEndpoints.id, id));
  }
}

export const storage = new DatabaseStorage();
