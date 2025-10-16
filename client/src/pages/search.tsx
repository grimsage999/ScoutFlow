import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Search as SearchIcon, X, Sparkles, Clock } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Search } from "@shared/schema";

const searchSchema = z.object({
  keywords: z.array(z.string()).min(1, "At least one keyword is required"),
  platforms: z.array(z.string()).min(1, "At least one platform is required"),
  minFollowers: z.number().optional(),
  maxFollowers: z.number().optional(),
  minEngagementRate: z.number().optional(),
  language: z.string().optional(),
  country: z.string().optional(),
  targetGame: z.string().optional(),
});

type SearchFormData = z.infer<typeof searchSchema>;

const platformOptions = [
  { value: "YOUTUBE", label: "YouTube" },
  { value: "TWITCH", label: "Twitch" },
  { value: "TIKTOK", label: "TikTok" },
  { value: "INSTAGRAM", label: "Instagram" },
];

export default function SearchPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [keywordInput, setKeywordInput] = useState("");

  const form = useForm<SearchFormData>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      keywords: [],
      platforms: [],
      minEngagementRate: 0,
    },
  });

  const { data: searchHistory } = useQuery<Search[]>({
    queryKey: ["/api/searches"],
    queryFn: () => fetch("/api/searches?limit=10").then(r => r.json()),
  });

  const createSearchMutation = useMutation({
    mutationFn: async (data: SearchFormData) => {
      const res = await apiRequest("POST", "/api/searches", {
        keywords: data.keywords,
        platforms: data.platforms,
        filters: {
          minFollowers: data.minFollowers,
          maxFollowers: data.maxFollowers,
          minEngagementRate: data.minEngagementRate,
          language: data.language,
          country: data.country,
          targetGame: data.targetGame,
        },
      });
      return res.json();
    },
    onSuccess: (search: Search) => {
      queryClient.invalidateQueries({ queryKey: ["/api/searches"] });
      toast({
        title: "Search created",
        description: "Your creator search is processing...",
      });
      navigate(`/searches/${search.id}`);
    },
    onError: (error: Error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to create search",
      });
    },
  });

  const addKeyword = () => {
    if (keywordInput.trim()) {
      const current = form.getValues("keywords");
      if (!current.includes(keywordInput.trim())) {
        form.setValue("keywords", [...current, keywordInput.trim()]);
        setKeywordInput("");
      }
    }
  };

  const removeKeyword = (keyword: string) => {
    const current = form.getValues("keywords");
    form.setValue("keywords", current.filter(k => k !== keyword));
  };

  const onSubmit = (data: SearchFormData) => {
    createSearchMutation.mutate(data);
  };

  const formatFollowers = (value: number) => {
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
    return value.toString();
  };

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-page-title">Creator Search & Discovery</h1>
        <p className="text-muted-foreground mt-1">Find high-value influencers with advanced filters</p>
      </div>

      <Card className="max-w-4xl mx-auto" data-testid="card-search-form">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Create New Search
          </CardTitle>
          <CardDescription>
            Enter keywords and filters to discover creators that match your criteria
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="keywords"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Keywords *</FormLabel>
                    <FormControl>
                      <div className="space-y-3">
                        <div className="flex gap-2">
                          <Input
                            placeholder='e.g., "Minecraft", "FPS", "Survival"'
                            value={keywordInput}
                            onChange={(e) => setKeywordInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addKeyword();
                              }
                            }}
                            data-testid="input-keyword"
                          />
                          <Button type="button" onClick={addKeyword} variant="outline" data-testid="button-add-keyword">
                            Add
                          </Button>
                        </div>
                        {field.value.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {field.value.map((keyword) => (
                              <Badge key={keyword} variant="secondary" className="gap-1" data-testid={`badge-keyword-${keyword}`}>
                                {keyword}
                                <button
                                  type="button"
                                  onClick={() => removeKeyword(keyword)}
                                  className="ml-1 hover:text-destructive"
                                  data-testid={`button-remove-keyword-${keyword}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="platforms"
                render={() => (
                  <FormItem>
                    <FormLabel>Platforms *</FormLabel>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {platformOptions.map((platform) => (
                        <FormField
                          key={platform.value}
                          control={form.control}
                          name="platforms"
                          render={({ field }) => (
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(platform.value)}
                                  onCheckedChange={(checked) => {
                                    const newValue = checked
                                      ? [...(field.value || []), platform.value]
                                      : field.value?.filter((v) => v !== platform.value) || [];
                                    field.onChange(newValue);
                                  }}
                                  data-testid={`checkbox-platform-${platform.value.toLowerCase()}`}
                                />
                              </FormControl>
                              <FormLabel className="font-normal cursor-pointer">
                                {platform.label}
                              </FormLabel>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Accordion type="single" collapsible className="border rounded-md">
                <AccordionItem value="advanced" className="border-0">
                  <AccordionTrigger className="px-4 hover:no-underline" data-testid="button-toggle-advanced-filters">
                    Advanced Filters
                  </AccordionTrigger>
                  <AccordionContent className="px-4 pb-4 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="minFollowers"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Min Followers</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="10000"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                                data-testid="input-min-followers"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="maxFollowers"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Max Followers</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="1000000"
                                {...field}
                                onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : undefined)}
                                data-testid="input-max-followers"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="minEngagementRate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Min Engagement Rate: {field.value}%</FormLabel>
                          <FormControl>
                            <Slider
                              min={0}
                              max={20}
                              step={0.5}
                              value={[field.value || 0]}
                              onValueChange={(values) => field.onChange(values[0])}
                              data-testid="slider-engagement-rate"
                            />
                          </FormControl>
                          <FormDescription>
                            Filter creators by minimum engagement rate
                          </FormDescription>
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <FormField
                        control={form.control}
                        name="language"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Language</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-language">
                                  <SelectValue placeholder="Select language" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="en">English</SelectItem>
                                <SelectItem value="es">Spanish</SelectItem>
                                <SelectItem value="fr">French</SelectItem>
                                <SelectItem value="de">German</SelectItem>
                                <SelectItem value="pt">Portuguese</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="country"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Country</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-country">
                                  <SelectValue placeholder="Select country" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="US">United States</SelectItem>
                                <SelectItem value="UK">United Kingdom</SelectItem>
                                <SelectItem value="CA">Canada</SelectItem>
                                <SelectItem value="AU">Australia</SelectItem>
                                <SelectItem value="BR">Brazil</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="targetGame"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Target Game (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Minecraft, Fortnite, League of Legends" {...field} data-testid="input-target-game" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>

              <div className="flex gap-3">
                <Button
                  type="submit"
                  size="lg"
                  disabled={createSearchMutation.isPending}
                  className="flex-1"
                  data-testid="button-start-search"
                >
                  <SearchIcon className="w-4 h-4 mr-2" />
                  {createSearchMutation.isPending ? "Starting Search..." : "Start Search"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => form.reset()}
                  data-testid="button-clear"
                >
                  Clear
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {searchHistory && searchHistory.length > 0 && (
        <Card data-testid="card-search-history">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Search History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {searchHistory.map((search) => (
                <div
                  key={search.id}
                  className="flex items-center justify-between p-3 rounded-md border hover-elevate cursor-pointer"
                  onClick={() => navigate(`/searches/${search.id}`)}
                  data-testid={`search-history-item-${search.id}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{search.keywords.join(", ")}</span>
                      <Badge variant="outline" className={
                        search.status === "COMPLETED" ? "border-success text-success" :
                        search.status === "PROCESSING" ? "border-primary text-primary" :
                        search.status === "FAILED" ? "border-destructive text-destructive" :
                        ""
                      }>
                        {search.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {search.platforms.join(", ")} • {search.creatorsFound || 0} creators found
                    </p>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(search.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
