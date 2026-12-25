import { MetadataRoute } from "next";
import { catalog } from "@/components/craft-page/catalog";
import { getPosts } from "@/lib/blog";
import { siteUrl } from "@/lib/site";

/**
 * One entry per page. Sections of the home page (`/#projects` and so on) are
 * left out: a sitemap lists documents, and crawlers drop the fragment.
 * The /quote/<n> pages are left out too: they exist for sharing and are
 * marked noindex, and a sitemap should only list pages meant for search.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  return [
    { url: siteUrl, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/craft`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    ...catalog.map((entry) => ({
      url: `${siteUrl}/craft/${entry.id}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${siteUrl}/resume`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/photography`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/status`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${siteUrl}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/split`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    ...getPosts().map((post) => ({
      url: `${siteUrl}/blog/${post.slug}`,
      lastModified: new Date(post.date),
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
