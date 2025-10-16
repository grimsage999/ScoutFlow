import { Youtube, Twitch } from "lucide-react";
import { SiTiktok, SiInstagram } from "react-icons/si";
import { cn } from "@/lib/utils";

type Platform = "YOUTUBE" | "TWITCH" | "TIKTOK" | "INSTAGRAM";

interface PlatformIconProps {
  platform: Platform;
  className?: string;
}

const platformConfig = {
  YOUTUBE: { icon: Youtube, color: "text-[#FF0000]", label: "YouTube" },
  TWITCH: { icon: Twitch, color: "text-[#9146FF]", label: "Twitch" },
  TIKTOK: { icon: SiTiktok, color: "text-foreground", label: "TikTok" },
  INSTAGRAM: { icon: SiInstagram, color: "text-[#E4405F]", label: "Instagram" },
};

export function PlatformIcon({ platform, className }: PlatformIconProps) {
  const config = platformConfig[platform];
  const Icon = config.icon;
  
  return (
    <Icon 
      className={cn("w-4 h-4", config.color, className)} 
      aria-label={config.label}
    />
  );
}
