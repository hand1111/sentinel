import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const docPages = [
    "",
    "/architecture",
    "/instructions",
    "/integration",
    "/watchers",
    "/configuration",
    "/security",
  ];
  return [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 1,
    },
    ...docPages.map((page) => ({
      url: `${SITE_URL}/docs${page}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
