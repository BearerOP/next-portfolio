import { pageImageSize, renderPageImage } from "@/lib/page-image";

export const size = pageImageSize;
export const contentType = "image/png";
export const alt = "Craft, by Ankit Yadav";

/** The link preview for this page. */
export default function Image() {
  return renderPageImage({
    label: "Lab // Craft",
    title: "Craft",
    description: "Interface components and interactions, with the code to copy.",
  });
}
