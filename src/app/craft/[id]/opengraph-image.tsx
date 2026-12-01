import { catalog } from "@/components/craft-page/catalog";
import { pageImageSize, renderPageImage } from "@/lib/page-image";

export const size = pageImageSize;
export const contentType = "image/png";
export const alt = "A craft component by Ankit Yadav";

/** The link preview for one craft: its category, name and description. */
export default function Image({ params }: { params: { id: string } }) {
  const entry = catalog.find((candidate) => candidate.id === params.id);
  return renderPageImage(
    entry
      ? { label: `Craft // ${entry.category}`, title: entry.name, description: entry.description }
      : { label: "Lab // Craft", title: "Craft" }
  );
}
