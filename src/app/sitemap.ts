import type { MetadataRoute } from "next";
import { CATALOG } from "@/lib/catalog";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kissa-sarvam.vercel.app";
const LAST_MODIFIED = new Date("2026-12-25T00:00:00.000Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: LAST_MODIFIED, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/listen`, lastModified: LAST_MODIFIED, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/create`, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/interact`, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/cards`, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 0.7 },
  ];

  const storyRoutes: MetadataRoute.Sitemap = CATALOG.map((book) => ({
    url: `${SITE_URL}/story/${book.id}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...storyRoutes];
}
