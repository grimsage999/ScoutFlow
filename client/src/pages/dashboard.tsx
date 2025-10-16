import { useQuery } from "@tanstack/react-query";
import { StatCard } from "@/components/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Briefcase, TrendingUp, DollarSign, Plus, Search as SearchIcon } from "lucide-react";
import { Link } from "wouter";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import type { Search, Campaign } from "@shared/schema";

const TIER_COLORS = {
  S: "hsl(271 81% 66%)",
  A: "hsl(217 91% 70%)",
  B: "hsl(142 71% 55%)",
  C: "hsl(38 92% 60%)",
  D: "hsl(0 84% 70%)",
};

export default function Dashboard() {
  const { data: stats } = useQuery<{
    totalCreators: number;
    activeCampaigns: number;
    conversionRate: number;
    totalROI: number;
  }>({
    queryKey: ["/api/analytics/overview"],
  });

  const { data: searches } = useQuery<Search[]>({
    queryKey: ["/api/searches"],
    queryFn: () => fetch("/api/searches?limit=5&sort=recent").then(r => r.json()),
  });

  const { data: campaigns } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns"],
    queryFn: () => fetch("/api/campaigns?status=ACTIVE&limit=3").then(r => r.json()),
  });

  const { data: tierDistribution } = useQuery<Array<{ name: string; value: number }>>({
    queryKey: ["/api/analytics/tier-distribution"],
  });

  const { data: outreachFunnel } = useQuery<Array<{ stage: string; count: number }>>({
    queryKey: ["/api/analytics/outreach-funnel"],
  });

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome to your influencer automation platform</p>
        </div>
        <div className="flex gap-2">
          <Link href="/search">
            <Button size="default" data-testid="button-new-search">
              <SearchIcon className="w-4 h-4 mr-2" />
              New Search
            </Button>
          </Link>
          <Link href="/campaigns/new">
            <Button variant="outline" size="default" data-testid="button-new-campaign">
              <Plus className="w-4 h-4 mr-2" />
              New Campaign
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Creators"
          value={stats?.totalCreators || 0}
          icon={Users}
          trend={{ value: 12, isPositive: true }}
          description="vs last month"
        />
        <StatCard
          title="Active Campaigns"
          value={stats?.activeCampaigns || 0}
          icon={Briefcase}
        />
        <StatCard
          title="Conversion Rate"
          value={`${stats?.conversionRate || 0}%`}
          icon={TrendingUp}
          trend={{ value: 5, isPositive: true }}
          description="vs last month"
        />
        <StatCard
          title="Projected ROI"
          value={`$${stats?.totalROI?.toLocaleString() || 0}`}
          icon={DollarSign}
          trend={{ value: 18, isPositive: true }}
          description="vs last month"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card data-testid="card-recent-searches">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle>Recent Searches</CardTitle>
            <Link href="/searches">
              <Button variant="ghost" size="sm" data-testid="button-view-all-searches">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {!searches || searches.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <SearchIcon className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No searches yet</p>
                <Link href="/search">
                  <Button variant="outline" size="sm" className="mt-4" data-testid="button-create-first-search">
                    Create your first search
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {searches.map((search) => (
                  <div
                    key={search.id}
                    className="flex items-center justify-between p-3 rounded-md border hover-elevate"
                    data-testid={`search-item-${search.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {search.keywords.join(", ")}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {search.platforms.join(", ")} • {search.creatorsFound || 0} creators
                      </p>
                    </div>
                    <Link href={`/searches/${search.id}`}>
                      <Button variant="ghost" size="sm" data-testid={`button-view-search-${search.id}`}>
                        View
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-active-campaigns">
          <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
            <CardTitle>Active Campaigns</CardTitle>
            <Link href="/campaigns">
              <Button variant="ghost" size="sm" data-testid="button-view-all-campaigns">
                View All
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {!campaigns || campaigns.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Briefcase className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>No active campaigns</p>
                <Link href="/campaigns/new">
                  <Button variant="outline" size="sm" className="mt-4" data-testid="button-create-first-campaign">
                    Create your first campaign
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {campaigns.map((campaign) => (
                  <div
                    key={campaign.id}
                    className="flex items-center justify-between p-3 rounded-md border hover-elevate"
                    data-testid={`campaign-item-${campaign.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{campaign.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {campaign.game} • ${campaign.budget}
                      </p>
                    </div>
                    <Link href={`/campaigns/${campaign.id}`}>
                      <Button variant="ghost" size="sm" data-testid={`button-view-campaign-${campaign.id}`}>
                        View
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card data-testid="card-tier-distribution">
          <CardHeader>
            <CardTitle>Creator Tier Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {!tierDistribution || tierDistribution.length === 0 ? (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={tierDistribution}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {tierDistribution.map((entry) => (
                      <Cell key={`cell-${entry.name}`} fill={TIER_COLORS[entry.name as keyof typeof TIER_COLORS]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-outreach-funnel">
          <CardHeader>
            <CardTitle>Outreach Funnel</CardTitle>
          </CardHeader>
          <CardContent>
            {!outreachFunnel || outreachFunnel.length === 0 ? (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={outreachFunnel}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                  <XAxis dataKey="stage" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
