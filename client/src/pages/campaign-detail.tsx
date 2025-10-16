import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Settings, Plus } from "lucide-react";
import { TierBadge } from "@/components/tier-badge";
import { PlatformIcon } from "@/components/platform-icon";
import type { Campaign, CampaignCreator, Creator } from "@shared/schema";

const statusColumns = [
  { id: "IDENTIFIED", label: "Identified", color: "bg-muted" },
  { id: "CONTACTED", label: "Contacted", color: "bg-primary/20" },
  { id: "RESPONDED", label: "Responded", color: "bg-warning/20" },
  { id: "SIGNED", label: "Signed", color: "bg-success/20" },
];

type CreatorWithRelations = Creator & {
  campaignCreator: CampaignCreator;
};

export default function CampaignDetail() {
  const [, params] = useRoute("/campaigns/:id");
  const [, navigate] = useLocation();
  const campaignId = params?.id;

  const { data: campaign, isLoading } = useQuery<Campaign>({
    queryKey: ["/api/campaigns", campaignId],
    enabled: !!campaignId,
  });

  const { data: creators } = useQuery<CreatorWithRelations[]>({
    queryKey: ["/api/campaigns", campaignId, "creators"],
    queryFn: () => fetch(`/api/campaigns/${campaignId}/creators`).then(r => r.json()),
    enabled: !!campaignId,
  });

  const getCreatorsByStatus = (status: string) => {
    return creators?.filter(c => c.campaignCreator.status === status) || [];
  };

  if (isLoading || !campaign) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-64" />
          <div className="h-96 bg-muted rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/campaigns")} data-testid="button-back">
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold" data-testid="text-campaign-name">{campaign.name}</h1>
          <p className="text-muted-foreground mt-1">{campaign.game}</p>
        </div>
        <Button variant="outline" size="sm" data-testid="button-settings">
          <Settings className="w-4 h-4 mr-2" />
          Settings
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <p className="text-sm text-muted-foreground">Budget</p>
              <p className="text-2xl font-mono font-bold" data-testid="text-budget">
                ${campaign.budget}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <Badge className="mt-1" data-testid="badge-status">
                {campaign.status}
              </Badge>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total Creators</p>
              <p className="text-2xl font-mono font-bold" data-testid="text-total-creators">
                {creators?.length || 0}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Created</p>
              <p className="text-sm font-medium">
                {new Date(campaign.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold">Outreach Pipeline</h2>
          <Button variant="outline" size="sm" data-testid="button-add-creators">
            <Plus className="w-4 h-4 mr-2" />
            Add Creators
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4" data-testid="kanban-board">
          {statusColumns.map((column) => {
            const columnCreators = getCreatorsByStatus(column.id);
            
            return (
              <Card key={column.id} className={column.color} data-testid={`kanban-column-${column.id.toLowerCase()}`}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium flex items-center justify-between">
                    <span>{column.label}</span>
                    <Badge variant="secondary" className="font-mono" data-testid={`badge-count-${column.id.toLowerCase()}`}>
                      {columnCreators.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {columnCreators.length === 0 ? (
                    <div className="text-center py-8 text-sm text-muted-foreground">
                      No creators
                    </div>
                  ) : (
                    columnCreators.map((creator) => (
                      <Card
                        key={creator.id}
                        className="p-3 hover-elevate cursor-pointer"
                        onClick={() => navigate(`/creators/${creator.id}`)}
                        data-testid={`creator-card-${creator.id}`}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={creator.avatar || undefined} alt={creator.displayName} />
                            <AvatarFallback className="text-xs">
                              {creator.displayName.substring(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{creator.displayName}</p>
                            <div className="flex items-center gap-1">
                              <PlatformIcon platform={creator.platform} className="w-3 h-3" />
                              <span className="text-xs text-muted-foreground truncate">
                                @{creator.username}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <TierBadge tier={creator.tier} className="scale-75 -ml-2" />
                          <span className="text-xs font-mono font-semibold">
                            {creator.totalScore}/100
                          </span>
                        </div>
                        {creator.campaignCreator.notes && (
                          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                            {creator.campaignCreator.notes}
                          </p>
                        )}
                      </Card>
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
