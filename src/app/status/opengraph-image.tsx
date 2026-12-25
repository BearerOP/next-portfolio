import { pageImageSize, renderPageImage } from "@/lib/page-image";

export const size = pageImageSize;
export const contentType = "image/png";
export const alt = "Status of bearerop.in";

/** The link preview for this page. */
export default function Image() {
  return renderPageImage({
    label: "Monitor // Status",
    title: "Status",
    description: "Whether bearerop.in is up, with its uptime over the last 90 days.",
  });
}
