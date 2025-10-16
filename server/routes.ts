import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertSearchSchema, insertCampaignSchema } from "@shared/schema";
import { z } from "zod";
import { tiktokAPI } from "./platforms/tiktok";
import { instagramAPI } from "./platforms/instagram";

// Mock creator data generator
function generateMockCreators(keywords: string[], platforms: string[], filters: any, count: number = 20) {
  const creators = [];
  const tiers = ["S", "A", "B", "C", "D"];
  const tierWeights = [0.1, 0.2, 0.3, 0.25, 0.15]; // S=10%, A=20%, B=30%, C=25%, D=15%
  
  for (let i = 0; i < count; i++) {
    const platform = platforms[Math.floor(Math.random() * platforms.length)] as any;
    const tier = weightedRandom(tiers, tierWeights) as any;
    const followers = Math.floor(Math.random() * 900000) + 100000;
    const engagementRate = (Math.random() * 10 + 1).toFixed(2);
    const score = calculateTierScore(tier);
    
    creators.push({
      platform,
      platformId: `${platform.toLowerCase()}_${Math.random().toString(36).substr(2, 9)}`,
      username: `${keywords[0].toLowerCase()}_${generateUsername()}`,
      displayName: `${keywords[0]} ${generateName()}`,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${i}`,
      bio: `Content creator focused on ${keywords.join(", ")}`,
      followers,
      engagementRate,
      averageViews: Math.floor(followers * 0.15),
      totalVideos: Math.floor(Math.random() * 500) + 50,
      country: filters.country || "US",
      language: filters.language || "en",
      totalScore: score,
      tier,
    });
  }
  
  return creators;
}

function weightedRandom<T>(items: T[], weights: number[]): T {
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let random = Math.random() * totalWeight;
  
  for (let i = 0; i < items.length; i++) {
    random -= weights[i];
    if (random <= 0) return items[i];
  }
  
  return items[items.length - 1];
}

function calculateTierScore(tier: string): number {
  const baseScores = { S: 90, A: 75, B: 60, C: 45, D: 30 };
  const base = baseScores[tier as keyof typeof baseScores];
  return base + Math.floor(Math.random() * 10);
}

function generateUsername(): string {
  const adjectives = ["pro", "epic", "super", "mega", "ultra"];
  const nouns = ["gamer", "streamer", "player", "creator", "legend"];
  return `${adjectives[Math.floor(Math.random() * adjectives.length)]}${nouns[Math.floor(Math.random() * nouns.length)]}${Math.floor(Math.random() * 999)}`;
}

function generateName(): string {
  const first = ["Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Avery", "Quinn"];
  const last = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller"];
  return `${first[Math.floor(Math.random() * first.length)]} ${last[Math.floor(Math.random() * last.length)]}`;
}

// Scoring algorithm
function calculateMoneyballScore(creator: any) {
  const reachScore = Math.min(30, Math.floor((creator.followers / 1000000) * 30));
  const engagementScore = Math.min(30, Math.floor(parseFloat(creator.engagementRate) * 3));
  const contentScore = Math.floor(Math.random() * 25) + 10;
  const authenticityScore = Math.floor(Math.random() * 15) + 5;
  
  const totalScore = reachScore + engagementScore + contentScore + authenticityScore;
  
  let tier: "S" | "A" | "B" | "C" | "D";
  if (totalScore >= 85) tier = "S";
  else if (totalScore >= 70) tier = "A";
  else if (totalScore >= 55) tier = "B";
  else if (totalScore >= 40) tier = "C";
  else tier = "D";
  
  return {
    reachScore,
    engagementScore,
    contentScore,
    authenticityScore,
    totalScore,
    tier,
    redFlags: totalScore < 50 ? ["Low engagement rate", "Inconsistent content quality"] : [],
  };
}

export function registerRoutes(app: Express): Server {
  // Analytics endpoints
  app.get("/api/analytics/overview", async (req, res) => {
    const data = await storage.getAnalyticsOverview();
    res.json(data);
  });

  app.get("/api/analytics/tier-distribution", async (req, res) => {
    const data = await storage.getTierDistribution();
    res.json(data);
  });

  app.get("/api/analytics/outreach-funnel", async (req, res) => {
    const data = await storage.getOutreachFunnel();
    res.json(data);
  });

  // Search endpoints
  app.get("/api/searches", async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    const searches = await storage.getSearches(undefined, limit);
    res.json(searches);
  });

  app.get("/api/searches/:id", async (req, res) => {
    const search = await storage.getSearchById(req.params.id);
    if (!search) return res.status(404).json({ error: "Search not found" });
    res.json(search);
  });

  app.post("/api/searches", async (req, res) => {
    try {
      const data = insertSearchSchema.parse(req.body);
      const search = await storage.createSearch({
        ...data,
        status: "PROCESSING",
      });
      
      // Simulate async processing with platform API integration
      setTimeout(async () => {
        let allCreatorData: any[] = [];
        
        // Fetch from platform APIs if selected
        if (data.platforms.includes('TIKTOK')) {
          try {
            const tiktokCreators = await tiktokAPI.searchCreators(
              data.keywords,
              data.filters?.minFollowers
            );
            allCreatorData = allCreatorData.concat(
              tiktokCreators.map(c => ({
                name: c.displayName,
                platform: 'TIKTOK' as const,
                subscribers: c.followerCount,
                avgViews: Math.floor(c.likeCount / c.videoCount),
                engagementRate: ((c.likeCount / c.videoCount / c.followerCount) * 100).toFixed(2),
                contentNiche: data.keywords[0] || 'general',
                email: `${c.username}@tiktok.business`,
                profileUrl: `https://tiktok.com/@${c.username}`,
                recentVideos: c.videoCount,
                bio: c.bio,
              }))
            );
          } catch (error) {
            console.error('[Search] TikTok API error:', error);
          }
        }
        
        if (data.platforms.includes('INSTAGRAM')) {
          try {
            const instagramCreators = await instagramAPI.searchCreators(
              data.keywords,
              data.filters?.minFollowers
            );
            allCreatorData = allCreatorData.concat(
              instagramCreators.map(c => ({
                name: c.name,
                platform: 'INSTAGRAM' as const,
                subscribers: c.followerCount,
                avgViews: Math.floor(c.followerCount * (c.engagementRate || 4) / 100),
                engagementRate: (c.engagementRate || 4).toFixed(2),
                contentNiche: data.keywords[0] || 'general',
                email: `${c.username}@instagram.business`,
                profileUrl: `https://instagram.com/${c.username}`,
                recentVideos: c.mediaCount,
                bio: c.biography,
              }))
            );
          } catch (error) {
            console.error('[Search] Instagram API error:', error);
          }
        }
        
        // Fallback to mock data for other platforms or if no results
        if (allCreatorData.length === 0) {
          allCreatorData = generateMockCreators(
            data.keywords,
            data.platforms,
            data.filters || {},
            20
          );
        }
        
        for (const creatorData of allCreatorData) {
          const scoreData = calculateMoneyballScore(creatorData);
          
          const creator = await storage.createCreator({
            ...creatorData,
            totalScore: scoreData.totalScore,
            tier: scoreData.tier,
          });
          
          await storage.createScore({
            creatorId: creator.id,
            reachScore: scoreData.reachScore,
            engagementScore: scoreData.engagementScore,
            contentScore: scoreData.contentScore,
            authenticityScore: scoreData.authenticityScore,
            redFlags: scoreData.redFlags,
            details: {},
          });
          
          await storage.addCreatorToSearch(search.id, creator.id);
        }
        
        await storage.updateSearchStatus(search.id, "COMPLETED", mockCreators.length);
      }, 2000);
      
      res.json(search);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create search" });
    }
  });

  app.get("/api/searches/:id/creators", async (req, res) => {
    const { tier, platform, sort } = req.query;
    const creators = await storage.getSearchCreators(req.params.id, {
      tier: tier as string,
      platform: platform as string,
      sort: sort as string,
    });
    res.json(creators);
  });

  // Creator endpoints
  app.get("/api/creators", async (req, res) => {
    const { tier, platform, limit } = req.query;
    const creators = await storage.getCreators({
      tier: tier as string,
      platform: platform as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });
    res.json(creators);
  });

  app.get("/api/creators/:id", async (req, res) => {
    const creator = await storage.getCreatorById(req.params.id);
    if (!creator) return res.status(404).json({ error: "Creator not found" });
    res.json(creator);
  });

  app.get("/api/creators/:id/score", async (req, res) => {
    const score = await storage.getScoreByCreatorId(req.params.id);
    if (!score) return res.status(404).json({ error: "Score not found" });
    res.json(score);
  });

  app.get("/api/creators/:id/performance", async (req, res) => {
    // Mock performance data
    const data = Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      views: Math.floor(Math.random() * 100000) + 50000,
      engagement: parseFloat((Math.random() * 5 + 3).toFixed(2)),
    }));
    res.json(data);
  });

  // Campaign endpoints
  app.get("/api/campaigns", async (req, res) => {
    const { status } = req.query;
    const campaigns = await storage.getCampaigns({
      status: status as string,
    });
    res.json(campaigns);
  });

  app.get("/api/campaigns/:id", async (req, res) => {
    const campaign = await storage.getCampaignById(req.params.id);
    if (!campaign) return res.status(404).json({ error: "Campaign not found" });
    res.json(campaign);
  });

  app.post("/api/campaigns", async (req, res) => {
    try {
      const data = insertCampaignSchema.parse(req.body);
      const campaign = await storage.createCampaign(data);
      res.json(campaign);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create campaign" });
    }
  });

  app.patch("/api/campaigns/:id", async (req, res) => {
    try {
      const campaign = await storage.getCampaignById(req.params.id);
      if (!campaign) return res.status(404).json({ error: "Campaign not found" });
      
      const oldStatus = campaign.status;
      const updates = insertCampaignSchema.partial().parse(req.body);
      const updatedCampaign = await storage.updateCampaign(req.params.id, updates);
      
      // Trigger webhook if status changed
      if (updates.status && updates.status !== oldStatus) {
        const { notifyCampaignStatusChange } = await import("./webhooks");
        await notifyCampaignStatusChange(req.params.id, oldStatus, updates.status, campaign.userId || undefined);
      }
      
      res.json(updatedCampaign);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to update campaign" });
    }
  });

  app.get("/api/campaigns/:id/creators", async (req, res) => {
    const creators = await storage.getCampaignCreators(req.params.id);
    res.json(creators);
  });

  app.post("/api/campaigns/:id/creators", async (req, res) => {
    try {
      await storage.addCreatorToCampaign({
        campaignId: req.params.id,
        creatorId: req.body.creatorId,
        status: "IDENTIFIED",
      });
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to add creator to campaign" });
    }
  });

  // Offer calculator endpoint
  app.post("/api/offers/calculate", async (req, res) => {
    const { estimatedReach, budget, type } = req.body;
    
    const baseRate = type === "CPV" ? 0.01 : 10;
    
    const conservative = {
      views: Math.floor(estimatedReach * 0.6),
      cost: budget * 0.8,
      roi: 0,
    };
    conservative.roi = Math.floor(((conservative.views * baseRate - conservative.cost) / conservative.cost) * 100);
    
    const realistic = {
      views: estimatedReach,
      cost: budget,
      roi: 0,
    };
    realistic.roi = Math.floor(((realistic.views * baseRate - realistic.cost) / realistic.cost) * 100);
    
    const optimistic = {
      views: Math.floor(estimatedReach * 1.5),
      cost: budget * 0.9,
      roi: 0,
    };
    optimistic.roi = Math.floor(((optimistic.views * baseRate - optimistic.cost) / optimistic.cost) * 100);
    
    res.json({ conservative, realistic, optimistic });
  });

  // Creator Lists endpoints
  app.get("/api/lists", async (req, res) => {
    const lists = await storage.getCreatorLists();
    res.json(lists);
  });

  app.get("/api/lists/:id", async (req, res) => {
    const list = await storage.getCreatorListById(req.params.id);
    if (!list) return res.status(404).json({ error: "List not found" });
    res.json(list);
  });

  app.post("/api/lists", async (req, res) => {
    try {
      const list = await storage.createCreatorList(req.body);
      res.json(list);
    } catch (error) {
      res.status(500).json({ error: "Failed to create list" });
    }
  });

  app.patch("/api/lists/:id", async (req, res) => {
    try {
      const list = await storage.updateCreatorList(req.params.id, req.body);
      res.json(list);
    } catch (error) {
      res.status(500).json({ error: "Failed to update list" });
    }
  });

  app.delete("/api/lists/:id", async (req, res) => {
    try {
      await storage.deleteCreatorList(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete list" });
    }
  });

  app.get("/api/lists/:id/creators", async (req, res) => {
    const creators = await storage.getListCreators(req.params.id);
    res.json(creators);
  });

  app.post("/api/lists/:id/creators", async (req, res) => {
    try {
      await storage.addCreatorToList(req.params.id, req.body.creatorId, req.body.position);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to add creator to list" });
    }
  });

  app.delete("/api/lists/:listId/creators/:creatorId", async (req, res) => {
    try {
      await storage.removeCreatorFromList(req.params.listId, req.params.creatorId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to remove creator from list" });
    }
  });

  // Tags endpoints
  app.get("/api/tags", async (req, res) => {
    const tags = await storage.getTags();
    res.json(tags);
  });

  app.post("/api/tags", async (req, res) => {
    try {
      const tag = await storage.createTag(req.body);
      res.json(tag);
    } catch (error) {
      res.status(500).json({ error: "Failed to create tag" });
    }
  });

  app.delete("/api/tags/:id", async (req, res) => {
    try {
      await storage.deleteTag(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete tag" });
    }
  });

  app.post("/api/creators/:id/tags", async (req, res) => {
    try {
      await storage.addTagToCreator(req.params.id, req.body.tagId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to add tag to creator" });
    }
  });

  app.delete("/api/creators/:creatorId/tags/:tagId", async (req, res) => {
    try {
      await storage.removeTagFromCreator(req.params.creatorId, req.params.tagId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to remove tag from creator" });
    }
  });

  app.get("/api/creators/:id/tags", async (req, res) => {
    const tags = await storage.getCreatorTags(req.params.id);
    res.json(tags);
  });

  // Webhook endpoints
  app.get("/api/webhooks", async (req, res) => {
    const webhooks = await storage.getWebhooks();
    res.json(webhooks);
  });

  app.post("/api/webhooks", async (req, res) => {
    try {
      const webhook = await storage.createWebhook(req.body);
      res.json(webhook);
    } catch (error) {
      res.status(500).json({ error: "Failed to create webhook" });
    }
  });

  app.patch("/api/webhooks/:id", async (req, res) => {
    try {
      const webhook = await storage.updateWebhook(req.params.id, req.body);
      res.json(webhook);
    } catch (error) {
      res.status(500).json({ error: "Failed to update webhook" });
    }
  });

  app.delete("/api/webhooks/:id", async (req, res) => {
    try {
      await storage.deleteWebhook(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete webhook" });
    }
  });

  const server = createServer(app);
  return server;
}
