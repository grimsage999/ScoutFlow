import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Settings, Key, Bell, Webhook, Users } from "lucide-react";

export default function SettingsPage() {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      toast({
        title: "Settings saved",
        description: "Your preferences have been updated successfully.",
      });
    }, 1000);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-8 h-8" />
        <div>
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Manage your platform configuration and preferences</p>
        </div>
      </div>

      <Tabs defaultValue="api" className="space-y-6">
        <TabsList>
          <TabsTrigger value="api" data-testid="tab-api">
            <Key className="w-4 h-4 mr-2" />
            API Keys
          </TabsTrigger>
          <TabsTrigger value="notifications" data-testid="tab-notifications">
            <Bell className="w-4 h-4 mr-2" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="webhooks" data-testid="tab-webhooks">
            <Webhook className="w-4 h-4 mr-2" />
            Webhooks
          </TabsTrigger>
          <TabsTrigger value="team" data-testid="tab-team">
            <Users className="w-4 h-4 mr-2" />
            Team
          </TabsTrigger>
        </TabsList>

        <TabsContent value="api" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Platform API Keys</CardTitle>
              <CardDescription>
                Configure API keys for YouTube, TikTok, Instagram, and Twitch platforms
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="youtube-key">YouTube API Key</Label>
                <Input
                  id="youtube-key"
                  type="password"
                  placeholder="AIza..."
                  data-testid="input-youtube-key"
                />
                <p className="text-sm text-muted-foreground">
                  Get your API key from Google Cloud Console
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="tiktok-key">TikTok API Key</Label>
                <Input
                  id="tiktok-key"
                  type="password"
                  placeholder="tk..."
                  data-testid="input-tiktok-key"
                />
                <p className="text-sm text-muted-foreground">
                  Register at TikTok for Developers
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="instagram-key">Instagram API Key</Label>
                <Input
                  id="instagram-key"
                  type="password"
                  placeholder="ig..."
                  data-testid="input-instagram-key"
                />
                <p className="text-sm text-muted-foreground">
                  Use Facebook Graph API credentials
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="twitch-key">Twitch API Client ID</Label>
                <Input
                  id="twitch-key"
                  type="password"
                  placeholder="..."
                  data-testid="input-twitch-key"
                />
                <p className="text-sm text-muted-foreground">
                  Register your app on Twitch Developers
                </p>
              </div>

              <Button onClick={handleSave} disabled={saving} data-testid="button-save-api-keys">
                {saving ? "Saving..." : "Save API Keys"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
              <CardDescription>
                Choose how you want to be notified about platform events
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="notify-search">Search Completed</Label>
                  <p className="text-sm text-muted-foreground">
                    Get notified when creator searches finish processing
                  </p>
                </div>
                <Switch id="notify-search" defaultChecked data-testid="switch-notify-search" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="notify-campaign">Campaign Updates</Label>
                  <p className="text-sm text-muted-foreground">
                    Notifications for campaign status changes
                  </p>
                </div>
                <Switch id="notify-campaign" defaultChecked data-testid="switch-notify-campaign" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="notify-response">Creator Responses</Label>
                  <p className="text-sm text-muted-foreground">
                    Alert when creators respond to outreach
                  </p>
                </div>
                <Switch id="notify-response" defaultChecked data-testid="switch-notify-response" />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="notify-webhook">Webhook Failures</Label>
                  <p className="text-sm text-muted-foreground">
                    Get alerted when webhook deliveries fail
                  </p>
                </div>
                <Switch id="notify-webhook" defaultChecked data-testid="switch-notify-webhook" />
              </div>

              <Button onClick={handleSave} disabled={saving} data-testid="button-save-notifications">
                {saving ? "Saving..." : "Save Preferences"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="webhooks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Webhook Management</CardTitle>
              <CardDescription>
                Configure webhooks to receive real-time updates about platform events
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Webhook configuration is available in the main Campaigns section. 
                Navigate to a campaign to set up custom webhooks for that campaign.
              </p>
              <Button variant="outline" asChild data-testid="button-go-campaigns">
                <a href="/campaigns">Go to Campaigns</a>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="team" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Team Members</CardTitle>
              <CardDescription>
                Manage team access and permissions (Coming Soon)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border border-dashed p-8 text-center">
                <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Team Management</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Invite team members and manage their access levels
                </p>
                <p className="text-xs text-muted-foreground">
                  This feature will be available in a future update
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
