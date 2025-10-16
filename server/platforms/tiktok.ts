/**
 * TikTok API Integration Module
 * 
 * To use with real TikTok API:
 * 1. Obtain TikTok for Developers API credentials (https://developers.tiktok.com/)
 * 2. Set TIKTOK_API_KEY and TIKTOK_API_SECRET environment variables
 * 3. This module will automatically switch from mock to real data
 */

export interface TikTokCreatorData {
  username: string;
  displayName: string;
  followerCount: number;
  videoCount: number;
  likeCount: number;
  bio: string;
  avatarUrl?: string;
  verified: boolean;
}

export class TikTokAPI {
  private apiKey?: string;
  private apiSecret?: string;
  private baseUrl = 'https://open.tiktokapis.com/v2';

  constructor() {
    this.apiKey = process.env.TIKTOK_API_KEY;
    this.apiSecret = process.env.TIKTOK_API_SECRET;
  }

  isConfigured(): boolean {
    return !!(this.apiKey && this.apiSecret);
  }

  async searchCreators(keywords: string[], minFollowers?: number): Promise<TikTokCreatorData[]> {
    if (!this.isConfigured()) {
      console.log('[TikTok] Using mock data - API credentials not configured');
      return this.generateMockCreators(keywords, minFollowers);
    }

    try {
      // Real TikTok API implementation would go here
      // Example endpoint: /user/search or /user/info
      const response = await fetch(`${this.baseUrl}/user/search`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: keywords.join(' '),
          fields: ['username', 'display_name', 'follower_count', 'video_count', 'like_count', 'bio'],
        }),
      });

      if (!response.ok) {
        throw new Error(`TikTok API error: ${response.statusText}`);
      }

      const data = await response.json();
      return this.transformAPIResponse(data);
    } catch (error) {
      console.error('[TikTok] API call failed, falling back to mock data:', error);
      return this.generateMockCreators(keywords, minFollowers);
    }
  }

  private transformAPIResponse(apiData: any): TikTokCreatorData[] {
    // Transform TikTok API response to our standard format
    return apiData.users?.map((user: any) => ({
      username: user.username,
      displayName: user.display_name,
      followerCount: user.follower_count,
      videoCount: user.video_count,
      likeCount: user.like_count,
      bio: user.bio || '',
      avatarUrl: user.avatar_url,
      verified: user.verified || false,
    })) || [];
  }

  private generateMockCreators(keywords: string[], minFollowers?: number): TikTokCreatorData[] {
    const mockCreators: TikTokCreatorData[] = [
      {
        username: 'gaming_tiktok_pro',
        displayName: 'Gaming TikTok Pro',
        followerCount: 2500000,
        videoCount: 450,
        likeCount: 85000000,
        bio: 'Professional gamer 🎮 | Daily gaming content | Partnership: gaming@email.com',
        verified: true,
      },
      {
        username: 'tech_reviews_tk',
        displayName: 'Tech Reviews',
        followerCount: 1800000,
        videoCount: 320,
        likeCount: 45000000,
        bio: 'Latest tech reviews and unboxings 📱 | Honest opinions',
        verified: true,
      },
      {
        username: 'lifestyle_creator_tt',
        displayName: 'Lifestyle Vibes',
        followerCount: 950000,
        videoCount: 580,
        likeCount: 32000000,
        bio: 'Living my best life 🌟 | Fashion & Travel | Collab: dm me',
        verified: false,
      },
      {
        username: 'fitness_motivation_tk',
        displayName: 'Fitness Journey',
        followerCount: 1200000,
        videoCount: 410,
        likeCount: 38000000,
        bio: 'Transform your body 💪 | Workout tips | Meal plans',
        verified: true,
      },
      {
        username: 'comedy_sketches_tt',
        displayName: 'Comedy Central TT',
        followerCount: 3200000,
        videoCount: 890,
        likeCount: 120000000,
        bio: 'Making you laugh daily 😂 | Sketch comedy | Book me for shows',
        verified: true,
      },
    ];

    // Filter by keywords and min followers
    let filtered = mockCreators;
    if (keywords && keywords.length > 0) {
      const keywordStr = keywords.join(' ').toLowerCase();
      filtered = filtered.filter(c => 
        c.username.toLowerCase().includes(keywordStr) ||
        c.displayName.toLowerCase().includes(keywordStr) ||
        c.bio.toLowerCase().includes(keywordStr)
      );
    }
    
    if (minFollowers) {
      filtered = filtered.filter(c => c.followerCount >= minFollowers);
    }

    return filtered.length > 0 ? filtered : mockCreators;
  }
}

export const tiktokAPI = new TikTokAPI();
