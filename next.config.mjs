// next.config.js

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a second build or dev server run beside the main one without the two
  // overwriting each other's output: NEXT_DIST_DIR=.next-verify next dev -p 3111
  distDir: process.env.NEXT_DIST_DIR || '.next',
  experimental: {
    // Files that server code reads from disk at request time, which the build cannot see by
    // following imports: the font and the lotus grounds the preview pictures are drawn with,
    // and the blog posts (a post's preview picture is drawn on demand).
    outputFileTracingIncludes: {
      '/**': ['./src/assets/fonts/**', './src/assets/og/**', './content/blog/**'],
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'assets.aceternity.com',
      },
      {
        protocol: 'https',
        hostname: 'firebasestorage.googleapis.com',
      },
      {
        protocol: 'https',
        hostname: 'ghchart.rshah.org',
      },
      {
        protocol: 'https',
        hostname: 'img.logo.dev',
      },
      {
        // Profile pictures in the Testimonials panel
        protocol: 'https',
        hostname: 'pbs.twimg.com',
      },
    ],
    deviceSizes: [640, 768, 1024, 1280, 1600], // Configure breakpoints for responsive images
    imageSizes: [16, 32, 48, 64, 96, 128, 144, 196], // Additional sizes for images
  },
};

export default nextConfig;