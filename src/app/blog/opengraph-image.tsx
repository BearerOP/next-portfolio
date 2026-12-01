import { pageImageSize, renderPageImage } from "@/lib/page-image";

export const size = pageImageSize;
export const contentType = "image/png";
export const alt = "Blog, by Ankit Yadav";

/** The link preview for this page. */
export default function Image() {
  return renderPageImage({
    label: "Journal // Blog",
    title: "Blog",
    description: "Notes on design engineering, motion, and the things I build.",
  });
}
