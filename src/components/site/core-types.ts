export const CORE_MODES = [
  { value: "chrome", label: "Chrome" },
  { value: "ink", label: "Ink" },
  { value: "wire", label: "Wire" },
] as const;

export type CoreMode = (typeof CORE_MODES)[number]["value"];
