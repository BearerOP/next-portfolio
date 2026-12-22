import { pageImageSize, renderPageImage } from "@/lib/page-image";

export const size = pageImageSize;
export const contentType = "image/png";
export const alt = "Photography, by Ankit Yadav";

/** The link preview for this page. */
export default function Image() {
  return renderPageImage({
    label: "Gallery // Photography",
    title: "Photography",
    description: "Skies, streets and places, taken on the way.",
  });
}
