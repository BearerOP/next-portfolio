import { MetadataRoute } from "next";

/**
 * Shown in the browser's install dialog; one wide (desktop) and one narrow (phone).
 * Retake both when the home page changes noticeably.
 * Declared apart from the manifest because Next's type predates `form_factor`
 * and `label`, which browsers require here.
 */
const screenshots = [
  {
    src: "/images/screenshot-desktop.png",
    sizes: "1280x720",
    type: "image/png",
    form_factor: "wide",
    label: "Home page on desktop",
  },
  {
    src: "/images/screenshot-mobile.png",
    sizes: "780x1688",
    type: "image/png",
    form_factor: "narrow",
    label: "Home page on a phone",
  },
];

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ankit Yadav - Portfolio",
    short_name: "Ankit's Portfolio",
    description:
      "Full Stack Developer specializing in React, Next.js, Node.js, and modern web technologies. Portfolio showcasing projects and experience.",
    start_url: "/",
    id: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0a0a0a",
    theme_color: "#6b9ff3",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    screenshots,
    categories: ["portfolio", "technology", "development"],
    orientation: "any",
    dir: "ltr",
    lang: "en-US",
  };
}