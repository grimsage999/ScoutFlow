import { db } from "./db";
import { 
  creators, 
  searches, 
  searchCreators, 
  campaigns, 
  campaignCreators, 
  scores, 
  offers,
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
}

export const storage = new DatabaseStorage();
