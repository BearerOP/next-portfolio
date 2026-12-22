import { PageFrame, Reveal } from "@/components/ds";
import { BlogPosts } from "@/components/home/blog-posts";
import { Crafts } from "@/components/home/crafts";
import { Education, Experience } from "@/components/home/experience";
import { GithubActivity } from "@/components/home/github-activity";
import { Insights } from "@/components/home/insights";
import { NowPlaying } from "@/components/home/now-playing";
import { Profile } from "@/components/home/profile";
import { Projects } from "@/components/home/projects";
import { Quote } from "@/components/home/quote";
import { Testimonials } from "@/components/home/testimonials";
import { TechStack } from "@/components/home/tech-stack";
import { SiteFooter } from "@/components/home/site-footer";
import { getPosts } from "@/lib/blog";
import { HashAnchor } from "@/components/hash-anchor";
import { Navbar } from "@/components/navbar";

export default function Home() {
  // Each section is one Panel; the order here is the order on the sheet.
  // The blog only takes a place once something is published.
  const sections = [
    Profile,
    GithubActivity,
    NowPlaying,
    Crafts,
    Projects,
    Testimonials,
    ...(getPosts().length > 0 ? [BlogPosts] : []),
    TechStack,
    Experience,
    Education,
    Insights,
    Quote,
  ];

  return (
    <>
      <Navbar />
      <HashAnchor />
      <PageFrame lotus="corners">
        <main className="flex flex-col gap-6">
          {sections.map((Section, index) => (
            <Reveal key={Section.name} index={index}>
              <Section />
            </Reveal>
          ))}
        </main>
        <SiteFooter />
      </PageFrame>
    </>
  );
}
