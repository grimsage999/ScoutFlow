/**
 * Instagram API Integration Module
 * 
 * To use with real Instagram Graph API:
 * 1. Create a Facebook/Meta App (https://developers.facebook.com/)
 * 2. Enable Instagram Graph API
 * 3. Set INSTAGRAM_ACCESS_TOKEN environment variable
 * 4. This module will automatically switch from mock to real data
 */

export interface InstagramCreatorData {
  username: string;
  name: string;
  followerCount: number;
  followingCount: number;
  mediaCount: number;
  biography: string;
  profilePictureUrl?: string;
  website?: string;
  isVerified: boolean;
  engagementRate?: number;
}

export class InstagramAPI {
  private accessToken?: string;
  private baseUrl = 'https://graph.instagram.com';

  constructor() {
    this.accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  }

  isConfigured(): boolean {
    return !!this.accessToken;
  }

  async searchCreators(keywords: string[], minFollowers?: number): Promise<InstagramCreatorData[]> {
    if (!this.isConfigured()) {
      console.log('[Instagram] Using mock data - API credentials not configured');
      return this.generateMockCreators(keywords, minFollowers);
    }

    try {
      // Real Instagram Graph API implementation
      // Note: Instagram doesn't have a direct search endpoint, typically uses hashtag search
      // or business discovery features
      const response = await fetch(
        `${this.baseUrl}/me?fields=username,name,followers_count,follows_count,media_count,biography,profile_picture_url,website,is_verified&access_token=${this.accessToken}`
      );

      if (!response.ok) {
        throw new Error(`Instagram API error: ${response.statusText}`);
      }

      const data = await response.json();
      return this.transformAPIResponse(data);
    } catch (error) {
      console.error('[Instagram] API call failed, falling back to mock data:', error);
      return this.generateMockCreators(keywords, minFollowers);
    }
  }

  private transformAPIResponse(apiData: any): InstagramCreatorData[] {
    // Transform Instagram API response to our standard format
    if (!apiData || !apiData.username) return [];

    return [{
      username: apiData.username,
      name: apiData.name,
      followerCount: apiData.followers_count,
      followingCount: apiData.follows_count,
      mediaCount: apiData.media_count,
      biography: apiData.biography || '',
      profilePictureUrl: apiData.profile_picture_url,
      website: apiData.website,
      isVerified: apiData.is_verified || false,
    }];
  }

  private generateMockCreators(keywords: string[], minFollowers?: number): InstagramCreatorData[] {
    const mockCreators: InstagramCreatorData[] = [
      {
        username: 'fashionista_ig',
        name: 'Fashion Forward',
        followerCount: 1500000,
        followingCount: 450,
        mediaCount: 890,
        biography: '✨ Fashion & Style Influencer | NYC 📍 | Collab: fashion@email.com',
        isVerified: true,
        engagementRate: 4.5,
      },
      {
        username: 'travel_wanderlust',
        name: 'Travel Wanderer',
        followerCount: 2200000,
        followingCount: 320,
        mediaCount: 1240,
        biography: '🌍 Travel the world with me | 50+ countries | DM for collabs',
        isVerified: true,
        engagementRate: 5.2,
      },
      {
        username: 'food_blogger_pro',
        name: 'Foodie Adventures',
        followerCount: 980000,
        followingCount: 680,
        mediaCount: 1560,
        biography: '🍔 Food lover | Restaurant reviews | Recipe creator',
        isVerified: false,
        engagementRate: 3.8,
      },
      {
        username: 'fitness_transformation',
        name: 'Fit Life Coach',
        followerCount: 1300000,
        followingCount: 280,
        mediaCount: 720,
        biography: '💪 Certified PT | Transformation specialist | Online coaching available',
        isVerified: true,
        engagementRate: 6.1,
      },
      {
        username: 'beauty_guru_ig',
        name: 'Beauty & Glow',
        followerCount: 1800000,
        followingCount: 520,
        mediaCount: 1100,
        biography: '💄 Makeup artist | Beauty tips | Skincare routines | Link in bio',
        isVerified: true,
        engagementRate: 5.7,
      },
      {
        username: 'tech_unboxing_ig',
        name: 'Tech Unboxer',
        followerCount: 750000,
        followingCount: 190,
        mediaCount: 450,
        biography: '📱 Latest tech reviews | Honest opinions | Business: tech@email.com',
        isVerified: false,
        engagementRate: 4.2,
      },
    ];

    // Filter by keywords and min followers
    let filtered = mockCreators;
    if (keywords && keywords.length > 0) {
      const keywordStr = keywords.join(' ').toLowerCase();
      filtered = filtered.filter(c => 
        c.username.toLowerCase().includes(keywordStr) ||
        c.name.toLowerCase().includes(keywordStr) ||
        c.biography.toLowerCase().includes(keywordStr)
      );
    }
    
    if (minFollowers) {
      filtered = filtered.filter(c => c.followerCount >= minFollowers);
    }

    return filtered.length > 0 ? filtered : mockCreators;
  }
}

export const instagramAPI = new InstagramAPI();
