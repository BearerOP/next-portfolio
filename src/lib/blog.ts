import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

/**
 * The blog is a folder of MDX files: content/blog/<slug>.mdx.
 * To publish, add a file (copy content/blog/_template.mdx) and deploy.
 * Files starting with `_` and posts marked `draft: true` are never listed.
 */
const DIRECTORY = path.join(process.cwd(), "content", "blog");
const WORDS_PER_MINUTE = 220;

export interface PostMeta {
  slug: string;
  title: string;
  description: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  tags: string[];
  /** Whole minutes, at least 1. */
  readingMinutes: number;
}

export interface Post extends PostMeta {
  /** The MDX body, without the front matter. */
  content: string;
}

function read(file: string): (Post & { draft: boolean }) | null {
  const slug = file.replace(/\.mdx?$/, "");
  const { data, content } = matter(fs.readFileSync(path.join(DIRECTORY, file), "utf8"));
  if (typeof data.title !== "string" || !data.date) {
    console.warn(`Blog: skipping ${file}, which needs a title and a date in its front matter`);
    return null;
  }
  return {
    slug,
    title: data.title,
    description: typeof data.description === "string" ? data.description : "",
    date: new Date(data.date).toISOString().slice(0, 10),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    readingMinutes: Math.max(1, Math.round(content.split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE)),
    draft: data.draft === true,
    content,
  };
}

/** Published posts, newest first. */
export function getPosts(): Post[] {
  if (!fs.existsSync(DIRECTORY)) return [];
  return fs
    .readdirSync(DIRECTORY)
    .filter((file) => /\.mdx?$/.test(file) && !file.startsWith("_"))
    .map(read)
    .filter((post): post is Post & { draft: boolean } => post !== null && !post.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((post) => post.slug === slug);
}

const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export const formatPostDate = (date: string) => longDate.format(new Date(date));
