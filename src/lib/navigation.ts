export const navItems = [
  { id: "about", label: "About", href: "#about" },
  { id: "stack", label: "Stack", href: "#stack" },
  { id: "core", label: "3D Core", href: "#core" },
  { id: "party", label: "Party", href: "#party" },
  { id: "links", label: "Links", href: "#links" },
] as const;

export type NavItem = (typeof navItems)[number];
