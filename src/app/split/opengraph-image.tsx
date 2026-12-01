import { pageImageSize, renderPageImage } from "@/lib/page-image";

export const size = pageImageSize;
export const contentType = "image/png";
export const alt = "Split, an image tool by Ankit Yadav";

/** The link preview for this page. */
export default function Image() {
  return renderPageImage({
    label: "Tool // Split",
    title: "Split",
    description: "Cut a wide image into parts that read as one picture in a multi-image post.",
  });
}
