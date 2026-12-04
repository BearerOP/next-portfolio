import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { ArrowLeft } from "lucide-react";
import { mdxComponents } from "@/components/blog/mdx";
import { Breadcrumbs, Button, Label, PageFrame, Panel, PanelSection, Tag } from "@/components/ds";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";
import { formatPostDate, getPost, getPosts } from "@/lib/blog";

interface Props {
  params: { slug: string };
}

// Posts are files, so every page is known at build time
export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slug }));
}

export function generateMetadata({ params }: Props): Metadata {
  const post = getPost(params.slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${post.slug}` },
    // Its own preview picture (opengraph-image.tsx beside this file), on X as well
    twitter: { card: "summary_large_image" },
    openGraph: { type: "article", title: post.title, description: post.description, publishedTime: post.date },
  };
}

export default function BlogPost({ params }: Props) {
  const post = getPost(params.slug);
  if (!post) notFound();

  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main>
          <Panel
            label="Journal // Post"
            meta={formatPostDate(post.date)}
            footer={
              <>
                <Button href="/blog" size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />}>
                  All posts
                </Button>
                <Label>{post.readingMinutes} min read</Label>
              </>
            }
          >
            <PanelSection>
              <div className="mb-3">
                <Breadcrumbs
                  items={[{ label: "Home", href: "/" }, { label: "Blog", href: "/blog" }, { label: post.title }]}
                />
              </div>
              <h1 className="font-sans text-2xl font-semibold tracking-tight">{post.title}</h1>
              {post.description && (
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{post.description}</p>
              )}
              {post.tags.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <li key={tag}>
                      <Tag>{tag}</Tag>
                    </li>
                  ))}
                </ul>
              )}
            </PanelSection>
            <PanelSection>
              <article className="flex flex-col gap-4">
                <MDXRemote source={post.content} components={mdxComponents} />
              </article>
            </PanelSection>
          </Panel>
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
