/** Every link that leaves the site says where the visitor came from. */
export const UTM_SOURCE = "bearerop.in";

/**
 * The address with `utm_source=bearerop.in` added, for a link that leaves this
 * site (another host over http or https, the site's own subdomains included).
 * Anything else comes back as it was: links within the site, mailto and tel,
 * and addresses that already name a source of their own.
 */
export function withUtm(href: string, base = typeof window === "undefined" ? undefined : window.location.href): string {
  let url: URL;
  try {
    url = new URL(href, base);
  } catch {
    return href;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return href;
  if (typeof window !== "undefined" && url.host === window.location.host) return href;
  if (url.searchParams.has("utm_source")) return href;
  url.searchParams.set("utm_source", UTM_SOURCE);
  return url.toString();
}
