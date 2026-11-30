import { PageFrame, Reveal } from "@/components/ds";
import { Crafts } from "@/components/home/crafts";
import { Education, Experience } from "@/components/home/experience";
import { GithubActivity } from "@/components/home/github-activity";
import { Insights } from "@/components/home/insights";
import { NowPlaying } from "@/components/home/now-playing";
import { Profile } from "@/components/home/profile";
import { Projects } from "@/components/home/projects";
import { Quote } from "@/components/home/quote";
import { TechStack } from "@/components/home/tech-stack";
import { SiteFooter } from "@/components/home/site-footer";
import { Navbar } from "@/components/navbar";

// Each section is one Panel; the order here is the order on the sheet.
const sections = [Profile, TechStack, GithubActivity, NowPlaying, Projects, Crafts, Experience, Education, Insights, Quote];

export default function Home() {
  return (
    <>
      <Navbar />
      <PageFrame>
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
