import { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/**
 * AI crawlers and assistants, named so the permission is explicit: several of
 * them only treat a site as open when their own user agent is listed.
 */
const agents = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Amazonbot",
  "Bytespider",
  "CCBot",
  "cohere-ai",
  "DuckAssistBot",
  "Meta-ExternalAgent",
  "MistralAI-User",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // `/_next/` stays crawlable: search engines need the CSS and JS to render the page
      { userAgent: "*", allow: "/", disallow: ["/api/"] },
      { userAgent: agents, allow: "/", disallow: ["/api/"] },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
