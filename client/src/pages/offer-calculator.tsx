import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Calculator, TrendingUp, TrendingDown, Minus, DollarSign, AlertCircle } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Alert, AlertDescription } from "@/components/ui/alert";

const offerSchema = z.object({
  creatorId: z.string().optional(),
  estimatedReach: z.number().min(1000, "Reach must be at least 1,000"),
  budget: z.number().min(100, "Budget must be at least $100"),
  type: z.enum(["CPV", "CPM"]),
});

type OfferFormData = z.infer<typeof offerSchema>;

type OfferCalculation = {
  conservative: { roi: number; views: number; cost: number };
  realistic: { roi: number; views: number; cost: number };
  optimistic: { roi: number; views: number; cost: number };
};

const scenarioConfig = {
  conservative: {
    label: "Conservative",
    icon: TrendingDown,
    color: "text-warning",
    bgColor: "bg-warning/10",
    borderColor: "border-warning/30",
  },
  realistic: {
    label: "Realistic",
    icon: Minus,
    color: "text-primary",
    bgColor: "bg-primary/10",
    borderColor: "border-primary/30",
  },
  optimistic: {
    label: "Optimistic",
    icon: TrendingUp,
    color: "text-success",
    bgColor: "bg-success/10",
    borderColor: "border-success/30",
  },
};

export default function OfferCalculator() {
  const [calculation, setCalculation] = useState<OfferCalculation | null>(null);

  const form = useForm<OfferFormData>({
    resolver: zodResolver(offerSchema),
    defaultValues: {
      type: "CPV",
      estimatedReach: 50000,
      budget: 1000,
    },
  });

  const calculateMutation = useMutation({
    mutationFn: async (data: OfferFormData) => {
      const res = await apiRequest("POST", "/api/offers/calculate", data);
      if (!res.ok) {
        throw new Error('Failed to calculate offer');
      }
      return res.json();
    },
    onSuccess: (result: OfferCalculation) => {
      setCalculation(result);
    },
  });

  const onSubmit = (data: OfferFormData) => {
    calculateMutation.mutate(data);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(Math.round(num));
  };

  const formatCurrency = (num: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-page-title">Offer Calculator</h1>
          <p className="text-muted-foreground mt-1">Calculate ROI projections for influencer partnerships</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-1" data-testid="card-calculator-form">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="w-5 h-5" />
                Calculator Inputs
              </CardTitle>
              <CardDescription>
                Enter campaign details to calculate ROI
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pricing Model</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="grid grid-cols-2 gap-4"
                          >
                            <div>
                              <RadioGroupItem
                                value="CPV"
                                id="cpv"
                                className="peer sr-only"
                              />
                              <label
                                htmlFor="cpv"
                                className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover-elevate peer-data-[state=checked]:border-primary cursor-pointer"
                                data-testid="radio-cpv"
                              >
                                <span className="text-sm font-medium">CPV</span>
                                <span className="text-xs text-muted-foreground">Cost Per View</span>
                              </label>
                            </div>
                            <div>
                              <RadioGroupItem
                                value="CPM"
                                id="cpm"
                                className="peer sr-only"
                              />
                              <label
                                htmlFor="cpm"
                                className="flex flex-col items-center justify-center rounded-md border-2 border-muted bg-popover p-4 hover-elevate peer-data-[state=checked]:border-primary cursor-pointer"
                                data-testid="radio-cpm"
                              >
                                <span className="text-sm font-medium">CPM</span>
                                <span className="text-xs text-muted-foreground">Cost Per Mille</span>
                              </label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="estimatedReach"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Estimated Reach: {formatNumber(field.value)}</FormLabel>
                        <FormControl>
                          <Slider
                            min={1000}
                            max={1000000}
                            step={1000}
                            value={[field.value]}
                            onValueChange={(values) => field.onChange(values[0])}
                            data-testid="slider-reach"
                          />
                        </FormControl>
                        <FormDescription>
                          Expected number of views/impressions
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="budget"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Budget</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                              type="number"
                              className="pl-9"
                              placeholder="1000"
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              data-testid="input-budget"
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          Total campaign budget in USD
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={calculateMutation.isPending}
                    data-testid="button-calculate"
                  >
                    {calculateMutation.isPending ? "Calculating..." : "Calculate ROI"}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>ROI Projections</CardTitle>
                <CardDescription>
                  Three scenario analysis for your influencer partnership
                </CardDescription>
              </CardHeader>
              <CardContent>
                {calculateMutation.isError && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Failed to calculate ROI. Please check your inputs and try again.
                    </AlertDescription>
                  </Alert>
                )}
                {!calculation ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <Calculator className="w-16 h-16 mx-auto mb-4 opacity-50" />
                    <p>Enter campaign details and calculate to see ROI projections</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.entries(scenarioConfig).map(([key, config]) => {
                      const data = calculation[key as keyof OfferCalculation];
                      const Icon = config.icon;
                      
                      return (
                        <Card
                          key={key}
                          className={`${config.bgColor} border ${config.borderColor}`}
                          data-testid={`card-scenario-${key}`}
                        >
                          <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-medium flex items-center gap-2">
                              <Icon className={`w-4 h-4 ${config.color}`} />
                              {config.label}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div>
                              <p className="text-xs text-muted-foreground">ROI</p>
                              <p className={`text-2xl font-mono font-bold ${config.color}`} data-testid={`text-roi-${key}`}>
                                {data.roi}%
                              </p>
                            </div>
                            <div className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Views</span>
                                <span className="font-mono">{formatNumber(data.views)}</span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Cost</span>
                                <span className="font-mono">{formatCurrency(data.cost)}</span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">CPV</span>
                                <span className="font-mono">
                                  ${(data.cost / data.views).toFixed(3)}
                                </span>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {calculation && (
              <Card data-testid="card-recommendation">
                <CardHeader>
                  <CardTitle>Recommendation</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Based on the calculations, the{" "}
                    <span className="text-foreground font-semibold">
                      {calculation.realistic.roi > 100 ? "realistic" : 
                       calculation.conservative.roi > 100 ? "conservative" : 
                       "optimistic"}
                    </span>{" "}
                    scenario shows positive ROI. Consider factors like audience alignment, 
                    content quality, and historical performance when making your final decision.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
