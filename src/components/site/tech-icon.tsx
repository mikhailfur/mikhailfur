import type { ComponentType } from "react";
import {
  SiDocker,
  SiGo,
  SiKubernetes,
  SiNextdotjs,
  SiNuxt,
  SiOllama,
  SiPython,
  SiTypescript,
} from "react-icons/si";
import { Rocket, Workflow } from "lucide-react";
import type { TechId } from "@/lib/schemas";
import { cn } from "@/lib/utils";

type IconComponent = ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;

const ICONS: Record<TechId, IconComponent> = {
  nextjs: SiNextdotjs,
  nuxt: SiNuxt,
  typescript: SiTypescript,
  comfyui: Workflow,
  ollama: SiOllama,
  python: SiPython,
  golang: SiGo,
  kubernetes: SiKubernetes,
  dokploy: Rocket,
  docker: SiDocker,
};

type TechIconProps = {
  id: TechId;
  className?: string;
};

export function TechIcon({ id, className }: TechIconProps) {
  const Icon = ICONS[id];
  return <Icon className={cn("size-6", className)} aria-hidden="true" />;
}
