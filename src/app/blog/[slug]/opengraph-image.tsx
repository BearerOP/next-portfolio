import { formatPostDate, getPost } from "@/lib/blog";
import { pageImageSize, renderPageImage } from "@/lib/page-image";

export const size = pageImageSize;
export const contentType = "image/png";
export const alt = "A post from Ankit Yadav's blog";

/** The link preview for one post: its date, title and description. */
export default function Image({ params }: { params: { slug: string } }) {
  const post = getPost(params.slug);
  return renderPageImage(
    post
      ? { label: `Blog // ${formatPostDate(post.date)}`, title: post.title, description: post.description }
      : { label: "Journal // Blog", title: "Blog" }
  );
}
