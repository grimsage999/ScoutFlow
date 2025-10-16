import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreatorCard } from "@/components/creator-card";
import { TierBadge } from "@/components/tier-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, RefreshCw, Filter, Loader2 } from "lucide-react";
import { useState } from "react";
import type { Search, Creator } from "@shared/schema";

export default function SearchResults() {
  const [, params] = useRoute("/searches/:id");
  const [, navigate] = useLocation();
  const searchId = params?.id;

  const [tierFilter, setTierFilter] = useState<string>("ALL");
  const [platformFilter, setPlatformFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<string>("score");

  const { data: search, isLoading: searchLoading } = useQuery<Search>({
    queryKey: ["/api/searches", searchId],
    queryFn: () => fetch(`/api/searches/${searchId}`).then(r => r.json()),
    enabled: !!searchId,
  });

  const { data: creators, isLoading: creatorsLoading } = useQuery<Creator[]>({
    queryKey: ["/api/searches", searchId, "creators", { tier: tierFilter, platform: platformFilter, sort: sortBy }],
    queryFn: () => {
      const params = new URLSearchParams();
      if (tierFilter !== "ALL") params.append("tier", tierFilter);
      if (platformFilter !== "ALL") params.append("platform", platformFilter);
      params.append("sort", sortBy);
      return fetch(`/api/searches/${searchId}/creators?${params}`).then(r => r.json());
    },
    enabled: !!searchId,
  });

  if (!searchId) {
    return (
      <div className="p-8">
        <Alert variant="destructive">
          <AlertDescription>Invalid search ID</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/search")} data-testid="button-back">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Search Results</h1>
          {search && search.keywords && search.platforms && (
            <p className="text-muted-foreground mt-1">
              {search.keywords.join(", ")} • {search.platforms.join(", ")}
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" data-testid="button-refresh">
          <RefreshCw className="w-4 h-4 mr-2" />
          Refresh
        </Button>
      </div>

      {search?.status === "PROCESSING" && (
        <Alert data-testid="alert-processing">
          <Loader2 className="h-4 w-4 animate-spin" />
          <AlertDescription>
            Search is processing... This may take a few minutes. The page will update automatically.
          </AlertDescription>
        </Alert>
      )}

      {search?.status === "FAILED" && (
        <Alert variant="destructive" data-testid="alert-failed">
          <AlertDescription>
            Search failed. Please try creating a new search with different criteria.
          </AlertDescription>
        </Alert>
      )}

      <Card className="p-4">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium">Filters:</span>
          </div>

          <Select value={tierFilter} onValueChange={setTierFilter}>
            <SelectTrigger className="w-[140px]" data-testid="select-tier-filter">
              <SelectValue placeholder="All Tiers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Tiers</SelectItem>
              <SelectItem value="S">S-Tier</SelectItem>
              <SelectItem value="A">A-Tier</SelectItem>
              <SelectItem value="B">B-Tier</SelectItem>
              <SelectItem value="C">C-Tier</SelectItem>
              <SelectItem value="D">D-Tier</SelectItem>
            </SelectContent>
          </Select>

          <Select value={platformFilter} onValueChange={setPlatformFilter}>
            <SelectTrigger className="w-[150px]" data-testid="select-platform-filter">
              <SelectValue placeholder="All Platforms" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Platforms</SelectItem>
              <SelectItem value="YOUTUBE">YouTube</SelectItem>
              <SelectItem value="TWITCH">Twitch</SelectItem>
              <SelectItem value="TIKTOK">TikTok</SelectItem>
              <SelectItem value="INSTAGRAM">Instagram</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[180px]" data-testid="select-sort">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="score">Highest Score</SelectItem>
              <SelectItem value="followers">Most Followers</SelectItem>
              <SelectItem value="engagement">Best Engagement</SelectItem>
            </SelectContent>
          </Select>

          <div className="ml-auto text-sm text-muted-foreground">
            {creators?.length || 0} creators found
          </div>
        </div>
      </Card>

      {creatorsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i} className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <Skeleton className="w-12 h-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-20 w-full" />
            </Card>
          ))}
        </div>
      ) : !creators || creators.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-muted-foreground">No creators found matching your criteria</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="creator-grid">
          {creators.map((creator) => (
            <CreatorCard
              key={creator.id}
              creator={creator}
              onViewProfile={() => navigate(`/creators/${creator.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
