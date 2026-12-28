import "./globals.css";
import { siteUrl } from "@/lib/site";
import { Caveat, Instrument_Serif } from "next/font/google";
import localFont from "next/font/local";
import { ThemeProvider } from "@/components/themeprovider";
import { ScrollToTopButton } from "@/components/scroll-to-top-button";
import { Toaster } from "@/components/ui/sonner";
import { ConditionalSplashLayout } from "@/components/conditional-splash-layout";
import { MotionProvider } from "@/components/motion-provider";
import { HoverSound } from "@/components/hover-sound";
import { SoundEffects } from "@/components/ui/sound";
import { InsightsBeacon } from "@/components/insights-beacon";
import { OfflineSupport } from "@/components/offline-support";
import { OutboundUtm } from "@/components/outbound-utm";
import { Analytics } from "@vercel/analytics/next"

// metadata imports
import { metadata, viewport } from "./metadata";
export { metadata, viewport };

// Toast provider
import { ToastProvider } from "@/components/toast-provider";

const instrumentSerif = Instrument_Serif({
  weight: ["400"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-instrument-serif",
});


// Enhanced JSON-LD structured data for SEO
const structuredData = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Ankit Yadav",
  url: siteUrl,
  image: `${siteUrl}/images/ankit-lotus-sage-green.png`,
  sameAs: [
    "https://github.com/bearerop",
    "https://linkedin.com/in/yadavankit189",
    "https://twitter.com/ankit_twt",
  ],
  jobTitle: "Full Stack Developer and Design Engineer",
  worksFor: {
    "@type": "Organization",
    name: "Freelancer / Open Source",
  },
  description: "Full Stack Developer specializing in React, Next.js, Node.js, and modern web technologies",
  knowsAbout: [
    "React",
    "Next.js",
    "Node.js",
    "TypeScript",
    "JavaScript",
    "Full Stack Development",
    "Web Development",
    "Frontend Development",
    "Backend Development",
    "MERN Stack"
  ],
};

// Geist and Geist Mono, from the `geist` package's own files. They are declared here, not imported
// from `geist/font/*`, for one reason: to name the font shown until they arrive. The package's
// stand-in for Geist is Arial enlarged by 6%, which on this site's words runs 4.5% wider than Geist
// (6.5% in headings), so text wrapped one way, then another when the font landed, and the page
// under it jumped a line. The stand-ins named here are fitted to the site's own text: see
// "Fallback fonts" in globals.css.
const geistSans = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  adjustFontFallback: false,
  fallback: ["Geist Fallback"],
});
const geistMono = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  adjustFontFallback: false,
  fallback: ["Geist Mono Fallback", "ui-monospace", "Menlo", "Monaco", "Courier New", "monospace"],
});

// Handwriting, used only by the Annotation component
const caveat = Caveat({ subsets: ["latin"], variable: "--font-hand" });

/** Storage keys copied to <html data-{key}> before first paint. Each is read by a `useSavedChoice`. */
const SAVED_CHOICES = ["projects-view", "craft-index-layout", "craft-package-manager"];

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} ${caveat.variable}`} suppressHydrationWarning>
      <head>
        {/* Skip the splash after the first visit of a session, before first paint */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("splash-seen")||location.pathname!=="/"){document.documentElement.dataset.splash="seen"}sessionStorage.setItem("splash-seen","1")}catch(e){}`,
          }}
        />
        {/* What only the browser knows, on <html> before first paint, so nothing has to change once React
            arrives: the layouts the visitor chose (see saved-choice.tsx) and which keyboard they have (the
            command menu's shortcut). The rules that read these are under "Saved choices" in globals.css. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var d=document.documentElement;try{${JSON.stringify(SAVED_CHOICES)}.forEach(function(k){var v=localStorage.getItem(k);if(v)d.setAttribute("data-"+k,v)})}catch(e){}if(!/Mac|iPhone|iPad/.test(navigator.platform))d.setAttribute("data-keys","other")})()`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />
      </head>
      <body
        className="min-h-screen bg-background antialiased"
      >
        <ConditionalSplashLayout>
          <MotionProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="dark"
              enableSystem={false}
              disableTransitionOnChange
            >
              {/* A short synthesised cue for every press, read from the control's role and data-sound */}
              <SoundEffects>{children}</SoundEffects>
              <Analytics />
              <Toaster richColors closeButton />
              {/* <TextSVG text="bearerop" /> */}
              <ScrollToTopButton />
              <HoverSound />
              <InsightsBeacon />
              <OfflineSupport />
              <OutboundUtm />
            </ThemeProvider>
          </MotionProvider>
        </ConditionalSplashLayout>
        <ToastProvider />
      </body>
    </html>
  );
}