import { jobQueue, type Job } from "./job-queue";
import { storage } from "../storage";
import { tiktokAPI } from "../platforms/tiktok";
import { instagramAPI } from "../platforms/instagram";

// Helper functions (moved from routes for reusability)
function generateMockCreators(keywords: string[], platforms: string[], filters: any, count: number = 20) {
  const creators = [];
  const tiers = ["S", "A", "B", "C", "D"];
  const tierWeights = [0.1, 0.2, 0.3, 0.25, 0.15];
  
  for (let i = 0; i < count; i++) {
    const platform = platforms[Math.floor(Math.random() * platforms.length)] as any;
    const tier = weightedRandom(tiers, tierWeights) as any;
    const followers = Math.floor(Math.random() * 900000) + 100000;
    const engagementRate = parseFloat((Math.random() * 10 + 1).toFixed(2));
    const score = calculateTierScore(tier);
    const username = `creator${i + 1}_${platform.toLowerCase()}`;
    const averageViews = Math.floor(followers * (engagementRate / 100));
    
    creators.push({
      platform,
      platformId: username,
      username: username,
      displayName: `Creator ${i + 1} (${keywords[0] || "gaming"})`,
      bio: `${keywords[0] || "Gaming"} content creator with ${followers.toLocaleString()} followers`,
      followers: followers || 0,
      engagementRate: engagementRate.toFixed(2),
      averageViews: averageViews || 0,
      totalVideos: Math.floor(Math.random() * 50) + 10,
    });
  }
  
  return creators;
}

function weightedRandom<T>(items: T[], weights: number[]): T {
  const total = weights.reduce((sum, w) => sum + w, 0);
  let random = Math.random() * total;
  for (let i = 0; i < items.length; i++) {
    random -= weights[i];
    if (random <= 0) return items[i];
  }
  return items[items.length - 1];
}

function calculateTierScore(tier: string): number {
  const scores: Record<string, number> = { S: 90, A: 75, B: 60, C: 45, D: 30 };
  return scores[tier] || 50;
}

function calculateMoneyballScore(creator: any) {
  const followers = creator.followers || creator.subscribers || 0;
  const engagementRate = parseFloat(creator.engagementRate) || 0;
  
  const reachScore = Math.min((followers / 1000000) * 100, 25);
  const engagementScore = Math.min(engagementRate * 2.5, 25);
  const contentScore = Math.min(Math.random() * 25, 25);
  const authenticityScore = Math.min(20 + Math.random() * 5, 25);
  
  const totalScore = Math.round(reachScore + engagementScore + contentScore + authenticityScore);
  
  let tier: "S" | "A" | "B" | "C" | "D";
  if (totalScore >= 85) tier = "S";
  else if (totalScore >= 70) tier = "A";
  else if (totalScore >= 55) tier = "B";
  else if (totalScore >= 40) tier = "C";
  else tier = "D";
  
  return {
    totalScore,
    tier,
    reachScore: Math.round(reachScore),
    engagementScore: Math.round(engagementScore),
    contentScore: Math.round(contentScore),
    authenticityScore: Math.round(authenticityScore),
  };
}

// Register creator search worker
jobQueue.registerWorker('creator-search', async (job: Job) => {
  const { searchId, keywords, platforms, filters } = job.data;
  
  console.log(`[Worker] Processing creator search job for search ${searchId}`);
  console.log(`[Worker] Keywords: ${keywords.join(', ')}, Platforms: ${platforms.join(', ')}`);
  
  try {
    let allCreatorData: any[] = [];
    
    // Fetch from platform APIs if selected
    if (platforms.includes('TIKTOK')) {
      try {
        console.log(`[Worker] Fetching TikTok creators...`);
        const tiktokCreators = await tiktokAPI.searchCreators(keywords, filters?.minFollowers);
        console.log(`[Worker] TikTok returned ${tiktokCreators.length} creators`);
        allCreatorData = allCreatorData.concat(
          tiktokCreators.map(c => {
            const avgViews = c.videoCount > 0 ? Math.floor(c.likeCount / c.videoCount) : 0;
            const engRate = c.followerCount > 0 && c.videoCount > 0 
              ? ((c.likeCount / c.videoCount / c.followerCount) * 100).toFixed(2)
              : "0.00";
            return {
              platform: 'TIKTOK' as const,
              platformId: c.username,
              username: c.username,
              displayName: c.displayName,
              bio: c.bio,
              followers: c.followerCount || 0,
              engagementRate: engRate,
              averageViews: avgViews,
              totalVideos: c.videoCount || 0,
            };
          })
        );
      } catch (error) {
        console.error('[Worker] TikTok API error:', error);
      }
    }
    
    if (platforms.includes('INSTAGRAM')) {
      try {
        console.log(`[Worker] Fetching Instagram creators...`);
        const instagramCreators = await instagramAPI.searchCreators(keywords, filters?.minFollowers);
        console.log(`[Worker] Instagram returned ${instagramCreators.length} creators`);
        allCreatorData = allCreatorData.concat(
          instagramCreators.map(c => {
            const engRate = c.engagementRate || 4;
            const avgViews = c.followerCount > 0 ? Math.floor(c.followerCount * engRate / 100) : 0;
            return {
              platform: 'INSTAGRAM' as const,
              platformId: c.username,
              username: c.username,
              displayName: c.name,
              bio: c.biography,
              followers: c.followerCount || 0,
              engagementRate: engRate.toFixed(2),
              averageViews: avgViews,
              totalVideos: c.mediaCount || 0,
            };
          })
        );
      } catch (error) {
        console.error('[Worker] Instagram API error:', error);
      }
    }
    
    // Fallback to mock data for other platforms or if no results
    if (allCreatorData.length === 0) {
      console.log(`[Worker] No API results, generating mock data...`);
      allCreatorData = generateMockCreators(keywords, platforms, filters || {}, 20);
    }
    
    console.log(`[Worker] Processing ${allCreatorData.length} creators...`);
    
    // Process and save creators
    let createdCount = 0;
    for (const creatorData of allCreatorData) {
      try {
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
          totalScore: scoreData.totalScore,
        });
        
        await storage.addCreatorToSearch(searchId, creator.id);
        createdCount++;
      } catch (error) {
        console.error(`[Worker] Error saving creator ${creatorData.username}:`, error);
      }
    }
    
    // Update search status
    await storage.updateSearchStatus(searchId, "COMPLETED", createdCount);
    
    console.log(`[Worker] Completed creator search job for search ${searchId} - ${createdCount} creators found`);
    
    return { createdCount, searchId };
  } catch (error) {
    console.error(`[Worker] Fatal error in job ${job.id}:`, error);
    // Update search to failed status
    await storage.updateSearchStatus(searchId, "FAILED", 0);
    throw error;
  }
});

console.log('[Workers] Creator search worker registered');
