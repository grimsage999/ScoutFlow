import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { TierBadge } from "./tier-badge";
import { PlatformIcon } from "./platform-icon";
import { Eye, Users, TrendingUp, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Creator } from "@shared/schema";

interface CreatorCardProps {
  creator: Creator;
  onViewProfile?: () => void;
  className?: string;
}

export function CreatorCard({ creator, onViewProfile, className }: CreatorCardProps) {
  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  return (
    <Card className={cn("hover-elevate", className)} data-testid={`card-creator-${creator.id}`}>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-4">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <Avatar className="w-12 h-12 border-2 border-border">
            <AvatarImage src={creator.avatar || undefined} alt={creator.displayName} />
            <AvatarFallback className="text-sm font-semibold">
              {creator.displayName.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold truncate" data-testid={`text-creator-name-${creator.id}`}>
                {creator.displayName}
              </h3>
              <PlatformIcon platform={creator.platform} />
            </div>
            <p className="text-sm text-muted-foreground truncate">@{creator.username}</p>
          </div>
        </div>
        <TierBadge tier={creator.tier} />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-muted-foreground">
              <Users className="w-3 h-3" />
              <span className="text-xs">Followers</span>
            </div>
            <p className="text-lg font-mono font-semibold" data-testid={`text-followers-${creator.id}`}>
              {formatNumber(creator.followers)}
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1 text-muted-foreground">
              <TrendingUp className="w-3 h-3" />
              <span className="text-xs">Eng. Rate</span>
            </div>
            <p className="text-lg font-mono font-semibold" data-testid={`text-engagement-${creator.id}`}>
              {creator.engagementRate}%
            </p>
          </div>
          {creator.averageViews !== null && creator.averageViews > 0 && (
            <div className="space-y-1 col-span-2">
              <div className="flex items-center gap-1 text-muted-foreground">
                <Eye className="w-3 h-3" />
                <span className="text-xs">Avg Views</span>
              </div>
              <p className="text-lg font-mono font-semibold">
                {formatNumber(creator.averageViews)}
              </p>
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between pt-2 border-t">
          <div className="text-sm">
            <span className="text-muted-foreground">Score: </span>
            <span className="font-mono font-semibold" data-testid={`text-score-${creator.id}`}>
              {creator.totalScore}/100
            </span>
          </div>
          <Button 
            size="sm" 
            variant="outline" 
            onClick={onViewProfile}
            data-testid={`button-view-profile-${creator.id}`}
          >
            <ExternalLink className="w-3 h-3 mr-1" />
            View Profile
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
