import { z } from "zod";

export const techIdSchema = z.enum([
  "nextjs",
  "nuxt",
  "typescript",
  "comfyui",
  "ollama",
  "python",
  "golang",
  "kubernetes",
  "dokploy",
  "docker",
]);

export const techCategorySchema = z.enum(["web", "ai", "infra"]);
export const techToneSchema = z.enum(["ink", "graphite", "fog", "paper"]);
export const techColumnsSchema = z.union([z.literal(3), z.literal(4), z.literal(6)]);

export const techSchema = z.object({
  id: techIdSchema,
  name: z.string().min(1),
  category: techCategorySchema,
  tag: z.string().min(1),
  note: z.string().min(1),
  tone: techToneSchema,
  columns: techColumnsSchema,
  featured: z.boolean().optional(),
});

export const socialIdSchema = z.enum(["github", "telegram", "discord-sensor", "namemc"]);

export const socialSchema = z.object({
  id: socialIdSchema,
  label: z.string().min(1),
  handle: z.string().min(1),
  href: z.url().refine((value) => value.startsWith("https://"), {
    message: "Social links must use HTTPS",
  }),
  description: z.string().min(1),
});

export const characterStatSchema = z.object({
  label: z.string().min(1),
  value: z.number().min(0),
  max: z.number().positive(),
  display: z.string().min(1),
});

export const characterSchema = z.object({
  id: z.enum(["kitsune", "neko", "usagi", "inari"]),
  name: z.string().min(1),
  tag: z.string().min(1),
  species: z.string().min(1),
  role: z.string().min(1),
  tagline: z.string().min(1),
  bio: z.string().min(1),
  quote: z.string().min(1),
  loadout: z.string().min(1),
  special: z.string().min(1),
  image: z.string().startsWith("/images/char-").endsWith(".webp"),
  imageAlt: z.string().min(1),
  stats: z.array(characterStatSchema).length(3),
});

export const profileSchema = z.object({
  handle: z.string().min(1).regex(/^[a-z0-9_]+$/),
  displayName: z.string().min(1),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  location: z.object({
    city: z.string().min(1),
    country: z.string().min(1),
    timeZone: z.string().min(1),
    utcOffset: z.string().min(1),
    coordinates: z.string().min(1),
  }),
  soundtrack: z
    .object({
      title: z.string().min(1),
      youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, "Expected an 11-character YouTube video id"),
      url: z
        .url()
        .refine((value) => value.startsWith("https://www.youtube.com/watch?v="), {
          message: "Soundtrack URL must be a YouTube watch URL over HTTPS",
        }),
    })
    .superRefine((soundtrack, ctx) => {
      if (soundtrack.url !== `https://www.youtube.com/watch?v=${soundtrack.youtubeId}`) {
        ctx.addIssue({
          code: "custom",
          message: "Soundtrack URL must point to the configured YouTube video",
          path: ["url"],
        });
      }
    }),
});

export const siteDataSchema = z
  .object({
    profile: profileSchema,
    socials: z.array(socialSchema).length(4),
    stack: z.array(techSchema).length(10),
    characters: z.array(characterSchema).length(4),
  })
  .superRefine((data, ctx) => {
    const uniqueChecks: Array<[string, string[]]> = [
      ["social", data.socials.map((item) => item.id)],
      ["stack", data.stack.map((item) => item.id)],
      ["character", data.characters.map((item) => item.id)],
    ];

    for (const [label, ids] of uniqueChecks) {
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate ${label} ids are not allowed`,
          path: [label === "social" ? "socials" : label === "stack" ? "stack" : "characters"],
        });
      }
    }

    for (const category of techCategorySchema.options) {
      const items = data.stack.filter((item) => item.category === category);
      const totalColumns = items.reduce((total, item) => total + item.columns, 0);
      if (items.length === 0 || totalColumns !== 12) {
        ctx.addIssue({
          code: "custom",
          message: `Stack category "${category}" must fill exactly one 12-column row`,
          path: ["stack"],
        });
      }
    }
  });

export type TechId = z.infer<typeof techIdSchema>;
export type TechCategory = z.infer<typeof techCategorySchema>;
export type TechTone = z.infer<typeof techToneSchema>;
export type TechItem = z.infer<typeof techSchema>;
export type SocialId = z.infer<typeof socialIdSchema>;
export type SocialLink = z.infer<typeof socialSchema>;
export type CharacterStat = z.infer<typeof characterStatSchema>;
export type Character = z.infer<typeof characterSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type SiteData = z.infer<typeof siteDataSchema>;
