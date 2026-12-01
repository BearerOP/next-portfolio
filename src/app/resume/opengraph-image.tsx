import { pageImageSize, renderPageImage } from "@/lib/page-image";

export const size = pageImageSize;
export const contentType = "image/png";
export const alt = "Resume of Ankit Yadav";

/** The link preview for this page. */
export default function Image() {
  return renderPageImage({
    label: "Document // Resume",
    title: "Ankit Yadav",
    description: "Founding frontend and app developer. Full stack developer and design engineer.",
  });
}
