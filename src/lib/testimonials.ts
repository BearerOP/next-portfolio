import { getTweet } from "react-tweet/api";

/**
 * Posts on X in which someone speaks about the work, newest first. Add one by
 * adding its address here; the words, name and picture are read from X when
 * the page is built, so nothing is retyped and nothing can be misquoted.
 */
export const testimonialPosts = [
  { handle: "10xdhruv", id: "2131215053764612450" },
  { handle: "wildheeart", id: "2129467597603393647" },
  { handle: "insanekrishnaa", id: "2129222870845055364" },
  { handle: "evilrabbit_", id: "2046113300254220550" },
] as const;

export interface Testimonial {
  id: string;
  handle: string;
  href: string;
  /** Missing when X did not hand the post over; the row then only links to it. */
  post?: { name: string; avatar: string; text: string; date: string };
}

/** How long a fetched post is kept before X is asked again. */
const REVALIDATE_SECONDS = 60 * 60 * 24;

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

/**
 * The words as the reader of the post sees them: X's display range leaves out
 * the "@name" a reply opens with and the link to attached media at the end.
 */
function displayText(text: string, [start, end]: readonly [number, number]) {
  return Array.from(text)
    .slice(start, end)
    .join("")
    .replace(/&(amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity] ?? entity)
    .trim();
}

export async function getTestimonials(): Promise<Testimonial[]> {
  return Promise.all(
    testimonialPosts.map(async ({ handle, id }) => {
      const base = { id, handle, href: `https://x.com/${handle}/status/${id}` };
      try {
        const tweet = await getTweet(id, { next: { revalidate: REVALIDATE_SECONDS } } as RequestInit);
        if (!tweet) return base;
        const text = displayText(tweet.text, tweet.display_text_range);
        if (!text) return base;
        return {
          ...base,
          handle: tweet.user.screen_name,
          post: {
            name: tweet.user.name,
            // X hands out a 48px picture; the same file exists at 200px
            avatar: tweet.user.profile_image_url_https.replace("_normal.", "_200x200."),
            text,
            date: tweet.created_at,
          },
        };
      } catch {
        return base;
      }
    }),
  );
}
