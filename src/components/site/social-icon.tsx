import type { SocialId } from "@/lib/schemas";
import { SiGithub, SiTelegram } from "react-icons/si";
import { Radar, Swords } from "lucide-react";
import { cn } from "@/lib/utils";

type SocialIconProps = {
  id: SocialId;
  className?: string;
};

export function SocialIcon({ id, className }: SocialIconProps) {
  const classes = cn("size-6", className);

  switch (id) {
    case "github":
      return <SiGithub className={classes} aria-hidden="true" />;
    case "telegram":
      return <SiTelegram className={classes} aria-hidden="true" />;
    case "discord-sensor":
      return <Radar className={classes} aria-hidden="true" strokeWidth={1.9} />;
    case "namemc":
      return <Swords className={classes} aria-hidden="true" strokeWidth={1.9} />;
  }
}
