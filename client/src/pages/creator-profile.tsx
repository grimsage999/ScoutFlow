import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { TierBadge } from "@/components/tier-badge";
import { PlatformIcon } from "@/components/platform-icon";
import { ScoreBreakdown } from "@/components/score-breakdown";
import { ArrowLeft, Mail, ExternalLink, Users, Eye, TrendingUp, Video } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { Creator, Score } from "@shared/schema";

export default function CreatorProfile() {
  const [, params] = useRoute("/creators/:id");
  const [, navigate] = useLocation();
  const creatorId = params?.id;

  const { data: creator, isLoading } = useQuery<Creator>({
    queryKey: ["/api/creators", creatorId],
    enabled: !!creatorId,
  });

  const { data: score } = useQuery<Score>({
    queryKey: ["/api/creators", creatorId, "score"],
    queryFn: () => fetch(`/api/creators/${creatorId}/score`).then(r => r.json()),
    enabled: !!creatorId,
  });

  const { data: performanceData } = useQuery<Array<{ date: string; views: number; engagement: number }>>({
    queryKey: ["/api/creators", creatorId, "performance"],
    enabled: !!creatorId,
  });

  if (isLoading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!creator) {
    return (
      <div className="p-8">
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">Creator not found</p>
        </Card>
      </div>
    );
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)} data-testid="button-back">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-3xl font-bold" data-testid="text-page-title">Creator Profile</h1>
      </div>

      <Card data-testid="card-creator-header">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row gap-6">
            <Avatar className="w-24 h-24 border-4 border-border">
              <AvatarImage src={creator.avatar || undefined} alt={creator.displayName} />
              <AvatarFallback className="text-2xl font-bold">
                {creator.displayName.substring(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h2 className="text-2xl font-bold" data-testid="text-creator-name">{creator.displayName}</h2>
                  <PlatformIcon platform={creator.platform} className="w-5 h-5" />
                  <TierBadge tier={creator.tier} />
                </div>
                <p className="text-muted-foreground">@{creator.username}</p>
                {creator.bio && <p className="mt-2 text-sm">{creator.bio}</p>}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="flex items-center gap-1 text-muted-foreground mb-1">
                    <Users className="w-4 h-4" />
                    <span className="text-sm">Followers</span>
                  </div>
                  <p className="text-2xl font-mono font-bold" data-testid="text-followers">
                    {formatNumber(creator.followers)}
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-muted-foreground mb-1">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-sm">Engagement</span>
                  </div>
                  <p className="text-2xl font-mono font-bold" data-testid="text-engagement">
                    {creator.engagementRate}%
                  </p>
                </div>
                {creator.averageViews !== null && creator.averageViews > 0 && (
                  <div>
                    <div className="flex items-center gap-1 text-muted-foreground mb-1">
                      <Eye className="w-4 h-4" />
                      <span className="text-sm">Avg Views</span>
                    </div>
                    <p className="text-2xl font-mono font-bold">
                      {formatNumber(creator.averageViews)}
                    </p>
                  </div>
                )}
                {creator.totalVideos !== null && creator.totalVideos > 0 && (
                  <div>
                    <div className="flex items-center gap-1 text-muted-foreground mb-1">
                      <Video className="w-4 h-4" />
                      <span className="text-sm">Videos</span>
                    </div>
                    <p className="text-2xl font-mono font-bold">
                      {creator.totalVideos}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {creator.contactEmail && (
                  <Button variant="default" data-testid="button-contact">
                    <Mail className="w-4 h-4 mr-2" />
                    Contact
                  </Button>
                )}
                <Button variant="outline" data-testid="button-view-channel">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  View Channel
                </Button>
                <Button variant="outline" data-testid="button-add-to-campaign">
                  Add to Campaign
                </Button>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Moneyball Score</p>
                <p className="text-4xl font-mono font-bold" data-testid="text-total-score">
                  {creator.totalScore}/100
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-[500px]">
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="content" data-testid="tab-content">Content</TabsTrigger>
          <TabsTrigger value="analytics" data-testid="tab-analytics">Analytics</TabsTrigger>
          <TabsTrigger value="notes" data-testid="tab-notes">Notes</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {score && <ScoreBreakdown score={score} />}

          {creator.country || creator.language ? (
            <Card>
              <CardHeader>
                <CardTitle>Additional Information</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4">
                {creator.country && (
                  <div>
                    <p className="text-sm text-muted-foreground">Country</p>
                    <p className="font-medium">{creator.country}</p>
                  </div>
                )}
                {creator.language && (
                  <div>
                    <p className="text-sm text-muted-foreground">Language</p>
                    <p className="font-medium">{creator.language}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}
        </TabsContent>

        <TabsContent value="content">
          <Card>
            <CardHeader>
              <CardTitle>Recent Content</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-center py-8">
                Content feed will be displayed here
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <Card data-testid="card-performance-analytics">
            <CardHeader>
              <CardTitle>Performance Over Time</CardTitle>
            </CardHeader>
            <CardContent>
              {performanceData && performanceData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={performanceData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="views"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      name="Views"
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="engagement"
                      stroke="hsl(var(--success))"
                      strokeWidth={2}
                      name="Engagement %"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  No performance data available
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notes">
          <Card>
            <CardHeader>
              <CardTitle>Notes & Comments</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-center py-8">
                Notes functionality will be available soon
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
