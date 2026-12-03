import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button, Label, Panel } from "@/components/ds";
import { formatPostDate, getPosts } from "@/lib/blog";

const pad = (value: number) => String(value).padStart(2, "0");

/** How many posts the home page shows before sending the reader to /blog. */
const SHOWN = 3;

/**
 * The latest posts. The home page only mounts this when there is at least
 * one post (see `src/app/page.tsx`), so there is no empty state here.
 */
export function BlogPosts() {
  const posts = getPosts();

  return (
    <Panel
      id="blog"
      draw
      label="Journal // Blog"
      meta={`Total: ${pad(posts.length)}`}
      footer={
        <>
          <Label>Newest first</Label>
          <Button href="/blog" size="sm" variant="ghost" icon={<ArrowRight className="size-4" />}>
            All posts
          </Button>
        </>
      }
    >
      <ul className="-mb-px">
        {posts.slice(0, SHOWN).map((post, index) => (
          <li key={post.slug} className="border-b border-line">
            <Link
              href={`/blog/${post.slug}`}
              data-hover-sound=""
              className="flex flex-col gap-2 p-4 transition-colors duration-ui ease-out hover:bg-fill focus-visible:bg-fill focus-visible:outline-none"
            >
              <Label>
                {pad(index + 1)} {"//"} {formatPostDate(post.date)} {"//"} {post.readingMinutes} min
              </Label>
              <h3 className="font-sans text-lg font-semibold tracking-tight">{post.title}</h3>
              {post.description && (
                <p className="text-xs leading-relaxed text-muted-foreground">{post.description}</p>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
