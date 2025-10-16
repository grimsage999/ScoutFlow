import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { Score } from "@shared/schema";

interface ScoreBreakdownProps {
  score: Score;
  className?: string;
}

const scoreCategories = [
  { key: "reachScore", label: "Reach", max: 30, description: "Audience size and growth" },
  { key: "engagementScore", label: "Engagement", max: 30, description: "Interaction rate and quality" },
  { key: "contentScore", label: "Content Quality", max: 25, description: "Production value and consistency" },
  { key: "authenticityScore", label: "Authenticity", max: 15, description: "Genuine audience and sponsorship fit" },
] as const;

export function ScoreBreakdown({ score, className }: ScoreBreakdownProps) {
  const totalScore = score.reachScore + score.engagementScore + score.contentScore + score.authenticityScore;
  
  return (
    <Card className={className} data-testid="card-score-breakdown">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Moneyball Score Breakdown</span>
          <span className="text-3xl font-mono font-bold" data-testid="text-total-score">
            {totalScore}/100
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {scoreCategories.map((category) => {
          const value = score[category.key];
          const percentage = (value / category.max) * 100;
          
          return (
            <div key={category.key} className="space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{category.label}</p>
                  <p className="text-sm text-muted-foreground">{category.description}</p>
                </div>
                <span className="text-lg font-mono font-semibold" data-testid={`text-${category.key}`}>
                  {value}/{category.max}
                </span>
              </div>
              <Progress value={percentage} className="h-2" />
            </div>
          );
        })}

        {score.redFlags && score.redFlags.length > 0 && (
          <Alert variant="destructive" data-testid="alert-red-flags">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="font-semibold mb-2">Red Flags Detected:</div>
              <ul className="list-disc list-inside space-y-1">
                {score.redFlags.map((flag, index) => (
                  <li key={index} className="text-sm">{flag}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {(!score.redFlags || score.redFlags.length === 0) && totalScore >= 70 && (
          <Alert className="border-success/50 bg-success/10" data-testid="alert-verified">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <AlertDescription className="text-success">
              High-quality creator with no red flags detected
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
