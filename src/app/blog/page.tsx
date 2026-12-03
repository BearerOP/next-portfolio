import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button, DrawIn, Label, PageFrame, Panel, PanelSection, Tag } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { formatPostDate, getPosts } from "@/lib/blog";

export const metadata: Metadata = {
  // Its own preview picture (opengraph-image.tsx beside this file), on X as well
  twitter: { card: "summary_large_image" },
  title: "Blog // Notes on design engineering",
  description: "Notes on design engineering, motion, and the things I build.",
  alternates: { canonical: "/blog" },
};

const pad = (value: number) => String(value).padStart(2, "0");

export default function Blog() {
  const posts = getPosts();

  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="Journal // Blog" meta={`Total: ${pad(posts.length)}`}>
            <PanelSection>
              <h1 className="font-sans text-2xl font-semibold tracking-tight">Blog</h1>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Notes on design engineering, motion, and the things I build.
              </p>
            </PanelSection>
          </Panel>

          <Panel
            label="Index // Posts"
            meta={posts.length ? "Newest first" : "Status: Drafting"}
            footer={
              <>
                <Button href="/" size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />}>
                  Home
                </Button>
                <Label>{posts.length ? `${pad(posts.length)} published` : "First post in progress"}</Label>
              </>
            }
          >
            {posts.length === 0 ? (
              // Drawn in: the empty sheet, sketched before anything is written on it
              <DrawIn duration={1800}>
              <div className="flex min-h-96 items-center justify-center bg-hatch p-4">
                <div className="flex max-w-sm flex-col items-center gap-2 border border-line-strong bg-background p-6 text-center">
                  <Label>00 {"//"} Empty</Label>
                  <h2 className="font-sans text-lg font-semibold tracking-tight">Nothing published yet</h2>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    The first posts are being written. They will be about design engineering, motion, and what I
                    learn building products. Check back soon.
                  </p>
                </div>
              </div>
              </DrawIn>
            ) : (
              <ul className="-mb-px">
                {posts.map((post, index) => (
                  <li key={post.slug} className="border-b border-line">
                    <Link
                      href={`/blog/${post.slug}`}
                      data-hover-sound=""
                      className="flex flex-col gap-2 p-4 transition-colors duration-ui ease-out hover:bg-fill focus-visible:bg-fill focus-visible:outline-none"
                    >
                      <Label>
                        {pad(index + 1)} {"//"} {formatPostDate(post.date)} {"//"} {post.readingMinutes} min
                      </Label>
                      <h2 className="font-sans text-lg font-semibold tracking-tight">{post.title}</h2>
                      {post.description && (
                        <p className="text-xs leading-relaxed text-muted-foreground">{post.description}</p>
                      )}
                      {post.tags.length > 0 && (
                        <span className="flex flex-wrap gap-2">
                          {post.tags.map((tag) => (
                            <Tag key={tag}>{tag}</Tag>
                          ))}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
