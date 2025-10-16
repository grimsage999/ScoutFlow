import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Tier = "S" | "A" | "B" | "C" | "D";

interface TierBadgeProps {
  tier: Tier;
  className?: string;
}

const tierConfig = {
  S: { label: "S-Tier", className: "bg-tier-S/20 text-tier-S border-tier-S/30" },
  A: { label: "A-Tier", className: "bg-tier-A/20 text-tier-A border-tier-A/30" },
  B: { label: "B-Tier", className: "bg-tier-B/20 text-tier-B border-tier-B/30" },
  C: { label: "C-Tier", className: "bg-tier-C/20 text-tier-C border-tier-C/30" },
  D: { label: "D-Tier", className: "bg-tier-D/20 text-tier-D border-tier-D/30" },
};

export function TierBadge({ tier, className }: TierBadgeProps) {
  const config = tierConfig[tier];
  
  return (
    <Badge 
      variant="outline" 
      className={cn("font-semibold border", config.className, className)}
      data-testid={`badge-tier-${tier}`}
    >
      {config.label}
    </Badge>
  );
}
