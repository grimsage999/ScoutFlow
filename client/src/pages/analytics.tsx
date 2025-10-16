import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Download, CalendarIcon, TrendingUp, Users, Target, DollarSign } from "lucide-react";
import { format, subDays, subMonths } from "date-fns";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from "recharts";
import { cn } from "@/lib/utils";

const TIER_COLORS = {
  S: "hsl(271 81% 66%)",
  A: "hsl(217 91% 70%)",
  B: "hsl(142 71% 55%)",
  C: "hsl(38 92% 60%)",
  D: "hsl(0 84% 70%)",
};

type DateRange = {
  from: Date;
  to: Date;
};

export default function AnalyticsPage() {
  const [dateRange, setDateRange] = useState<DateRange>({
    from: subMonths(new Date(), 1),
    to: new Date(),
  });
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');

  const { data: stats } = useQuery<{
    totalCreators: number;
    activeCampaigns: number;
    conversionRate: number;
    totalROI: number;
  }>({
    queryKey: ["/api/analytics/overview"],
  });

  const { data: tierDistribution } = useQuery<Array<{ name: string; value: number }>>({
    queryKey: ["/api/analytics/tier-distribution"],
  });

  const { data: outreachFunnel } = useQuery<Array<{ stage: string; count: number }>>({
    queryKey: ["/api/analytics/outreach-funnel"],
  });

  const platformData = [
    { name: "YouTube", value: 35, color: "#FF0000" },
    { name: "Twitch", value: 28, color: "#9146FF" },
    { name: "TikTok", value: 22, color: "#000000" },
    { name: "Instagram", value: 15, color: "#E4405F" },
  ];

  const performanceData = [
    { month: "Jan", campaigns: 4, conversions: 12, roi: 15000 },
    { month: "Feb", campaigns: 6, conversions: 18, roi: 22000 },
    { month: "Mar", campaigns: 5, conversions: 15, roi: 18000 },
    { month: "Apr", campaigns: 8, conversions: 24, roi: 31000 },
    { month: "May", campaigns: 7, conversions: 21, roi: 27000 },
    { month: "Jun", campaigns: 9, conversions: 27, roi: 35000 },
  ];

  const handleQuickRange = (range: string) => {
    const now = new Date();
    switch (range) {
      case "7d":
        setDateRange({ from: subDays(now, 7), to: now });
        break;
      case "30d":
        setDateRange({ from: subDays(now, 30), to: now });
        break;
      case "90d":
        setDateRange({ from: subDays(now, 90), to: now });
        break;
      case "1y":
        setDateRange({ from: subMonths(now, 12), to: now });
        break;
    }
  };

  const exportData = () => {
    const data = {
      stats,
      tierDistribution,
      outreachFunnel,
      platformData,
      performanceData,
      dateRange: {
        from: dateRange.from.toISOString(),
        to: dateRange.to.toISOString(),
      },
    };

    if (exportFormat === 'json') {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-${format(new Date(), 'yyyy-MM-dd')}.json`;
      a.click();
    } else {
      // CSV export
      let csv = "Metric,Value\n";
      csv += `Total Creators,${stats?.totalCreators || 0}\n`;
      csv += `Active Campaigns,${stats?.activeCampaigns || 0}\n`;
      csv += `Conversion Rate,${stats?.conversionRate || 0}%\n`;
      csv += `Total ROI,$${stats?.totalROI || 0}\n\n`;
      
      csv += "Tier,Count\n";
      tierDistribution?.forEach(item => {
        csv += `${item.name},${item.value}\n`;
      });

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `analytics-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      a.click();
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Advanced Analytics</h1>
          <p className="text-muted-foreground mt-1">Comprehensive insights and performance metrics</p>
        </div>
        <div className="flex gap-2">
          <Select value={exportFormat} onValueChange={(v) => setExportFormat(v as 'csv' | 'json')}>
            <SelectTrigger className="w-32" data-testid="select-export-format">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="csv">CSV</SelectItem>
              <SelectItem value="json">JSON</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={exportData} data-testid="button-export">
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Date Range Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Date Range</CardTitle>
          <CardDescription>Filter analytics by custom date range</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => handleQuickRange("7d")} data-testid="button-range-7d">
              Last 7 Days
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleQuickRange("30d")} data-testid="button-range-30d">
              Last 30 Days
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleQuickRange("90d")} data-testid="button-range-90d">
              Last 90 Days
            </Button>
            <Button variant="outline" size="sm" onClick={() => handleQuickRange("1y")} data-testid="button-range-1y">
              Last Year
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" data-testid="button-custom-range">
                  <CalendarIcon className="w-4 h-4 mr-2" />
                  {dateRange.from && dateRange.to
                    ? `${format(dateRange.from, "MMM d")} - ${format(dateRange.to, "MMM d, yyyy")}`
                    : "Custom Range"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={{ from: dateRange.from, to: dateRange.to }}
                  onSelect={(range) => {
                    if (range?.from && range?.to) {
                      setDateRange({ from: range.from, to: range.to });
                    }
                  }}
                  numberOfMonths={2}
                  data-testid="calendar-date-range"
                />
              </PopoverContent>
            </Popover>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card data-testid="card-metric-creators">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Creators</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalCreators || 0}</div>
            <p className="text-xs text-muted-foreground">Across all platforms</p>
          </CardContent>
        </Card>
        <Card data-testid="card-metric-campaigns">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Campaigns</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.activeCampaigns || 0}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>
        <Card data-testid="card-metric-conversion">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.conversionRate || 0}%</div>
            <p className="text-xs text-muted-foreground">Contacted to signed</p>
          </CardContent>
        </Card>
        <Card data-testid="card-metric-roi">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Projected ROI</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${(stats?.totalROI || 0).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Expected return</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tier Distribution */}
        <Card data-testid="card-tier-distribution">
          <CardHeader>
            <CardTitle>Creator Tier Distribution</CardTitle>
            <CardDescription>Quality breakdown across all creators</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={tierDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {tierDistribution?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={TIER_COLORS[entry.name as keyof typeof TIER_COLORS]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Platform Distribution */}
        <Card data-testid="card-platform-distribution">
          <CardHeader>
            <CardTitle>Platform Distribution</CardTitle>
            <CardDescription>Creator distribution across platforms</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={platformData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#8884d8">
                  {platformData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Outreach Funnel */}
        <Card data-testid="card-outreach-funnel">
          <CardHeader>
            <CardTitle>Outreach Funnel</CardTitle>
            <CardDescription>Creator engagement pipeline</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={outreachFunnel} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="stage" type="category" width={100} />
                <Tooltip />
                <Bar dataKey="count" fill="hsl(217 91% 70%)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Performance Over Time */}
        <Card data-testid="card-performance-trend">
          <CardHeader>
            <CardTitle>Performance Trend</CardTitle>
            <CardDescription>Campaign performance over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="campaigns" stroke="hsl(217 91% 70%)" />
                <Line type="monotone" dataKey="conversions" stroke="hsl(142 71% 55%)" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
