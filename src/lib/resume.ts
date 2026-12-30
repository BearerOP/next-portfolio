import { siteUrl } from "./site";

// ============================================================================
// RESUME DATA - Complete Profile Information
// ============================================================================

// Personal Information
export const personalInfo = {
  fullName: "Ankit Yadav",
  firstName: "Ankit",
  lastName: "Yadav",
  title: "Founding Frontend and App Developer",
  headline: "Passionate Frontend Developer crafting elegant solutions",
  bio: "Experienced frontend developer proficient in web development, software engineering, and building scalable applications. Passionate about creating seamless user experiences and robust backend systems.",
  location: {
    city: "Rajasthan",
    country: "India",
  },
  age: 22,
  website: siteUrl,
  avatar: "/images/gabimaru.jpg", // Update with your avatar path
  resumeUrl: "https://dub.sh/resume189",
} as const;

/**
 * The Google Drive share link of the resume PDF (".../file/d/<id>/view").
 * The /resume page embeds Drive's own preview of it, so replacing the file in
 * Drive updates the site with no deploy. The file must be shared as
 * "Anyone with the link". Empty: the page falls back to a link out.
 */
const resumeDriveUrl: string = "https://drive.google.com/file/d/1513g3-9RBbzPEjsMEavDx3EvUddggFtL/view";

const resumeFileId = resumeDriveUrl.match(/\/d\/([\w-]+)|[?&]id=([\w-]+)/)?.slice(1).find(Boolean);
//https://drive.google.com/file/d/15ULeR-4YowSrZhRT37KcJ4OheFh298vD/view
/** Drive's embeddable viewer for the resume, or `undefined` until the link above is set. */
export const resumePreviewUrl = resumeFileId
  ? `https://drive.google.com/file/d/${resumeFileId}/preview`
  : undefined;


// Contact Information
export const contactInfo = {
  email: "work.ankit189@gmail.com",
  phone: "+91-8302524658", // Add your phone number
  linkedin: "https://www.linkedin.com/in/yadavankit189/",
  github: "https://github.com/BearerOP",
  twitter: "https://x.com/ankit_twt",
  twitterHandle: "@ankit_twt",
} as const;

// Social Links
export const socialLinks = [
  {
    platform: "Twitter",
    url: "https://x.com/ankit_twt",
    username: "@ankit_twt",
    icon: "twitter",
  },
  {
    platform: "LinkedIn",
    url: "https://www.linkedin.com/in/yadavankit189/",
    username: "yadavankit189",
    icon: "linkedin",
  },
  {
    platform: "GitHub",
    url: "https://github.com/BearerOP",
    username: "BearerOP",
    icon: "github",
  },
  {
    platform: "Email",
    url: "mailto:work.ankit189@gmail.com",
    username: "work.ankit189@gmail.com",
    icon: "mail",
  },
] as const;

// Education
export const education = [
  {
    id: "edu-1",
    institution: "Laxmi Devi Institute of Engineering and Technology",
    degree: "Bachelor of Technology (B.Tech)",
    field: "Computer Science Engineering",
    location: "Alwar, Rajasthan",
    startDate: "2021",
    endDate: "2025",
    gpa: "8.31",
    cgpa: "8.31 CGPA",
    logo: "/images/logos/liet-logo.jpeg",
    achievements: [
      "Maintained 8.31 CGPA throughout the program",
      "Coursework: Java, Python, C/C++, JavaScript, DSA, OOPs",
    ],
    description: "Focused on software engineering, data structures, object-oriented programming, and web development.",
  },
  {
    id: "edu-2",
    institution: "Vijay Laxmi Memorial Sr. Sec. School",
    degree: "12th Standard",
    field: "PCM (Physics, Chemistry, Mathematics)",
    location: "Alwar, Rajasthan",
    startDate: "2020",
    endDate: "2021",
    gpa: "79.00",
    percentage: "79.00%",
    logo: "/images/logos/vlm-logo.png",
    achievements: [
      "Completed Senior Secondary with 79% in PCM stream",
    ],
    description: "Senior Secondary education with focus on Science and Mathematics.",
  },
] as const;

// Work Experience
export const workExperience = [
  {
    id: "elara",
    company: "Elara AI",
    position: "Founding Frontend and App Developer",
    location: "Remote",
    websiteUrl: "https://joinelara.com",
    relatedLinks: [
      {
        label: "Mobile App (iOS)",
        url: "https://apps.apple.com/us/app/elara-ai/id6759782185",
      },
      {
        label: "Mobile App (Android)",
        url: "https://play.google.com/store/apps/details?id=com.joinelara.app",
      },
      {
        label: "Chrome Extension",
        url: "https://chromewebstore.google.com/detail/elara-virtual-try-on/mogecocckgjongfincjbemeogplbblii?hl=en-US&utm_source=ext_sidebar",
      },
    ],
    startDate: "December 2025",
    endDate: "Present",
    current: true,
    logo: "/images/logos/elara-icon.png",
    description: "Founding frontend and app developer on Elara AI, an AI fashion stylist with virtual try-on, on iOS, Android, the web and a browser extension.",
    responsibilities: [
      "Shipped iOS and Android apps from one React Native and Expo codebase, reaching 5,000+ installs and 4x growth in Android monthly active devices in 90 days",
      "Built virtual try-on with live progress, Live Activities, and prompt edits, plus a live-camera wardrobe scan",
      "Designed a Liquid Glass UI, 8 home and lock screen widgets, a Control Center control, and rich push",
      "Added SSE streaming that resumes after network drops and cut the Android crash rate by 31%",
      "Shipped in-app purchase subscriptions with paywalls and plan limits, plus Sign in with Apple and Google",
    ],
    technologies: ["React Native", "Expo", "Reanimated", "WidgetKit", "Next.js", "Motion", "Zustand", "Tailwind CSS"],
  },
  {
    id: "jan-suraaj",
    company: "Jan Suraaj Consultants Pvt. Ltd.",
    position: "Full Stack Developer",
    location: "Patna, Bihar",
    websiteUrl: "https://jansuraaj.org",
    startDate: "September 2025",
    endDate: "November 2025",
    current: false,
    logo: "/images/logos/jspt-logo.png",
    description: "Built electoral software supporting campaign operations for the Bihar Assembly Elections 2025.",
    responsibilities: [
      "Built EVM-style voting interfaces with LED indicators and audio feedback for the Bihar Assembly Elections 2025, used across 243 constituencies",
      "Automated constituency analysis with Google Apps Script and built opinion poll and prediction dashboards covering 13M+ registered voters",
    ],
    technologies: ["Next.js", "Framer Motion", "TypeScript", "Tailwind CSS", "React", "Google Apps Script", "JavaScript", "Data Visualization", "Dashboard Development", "Electoral Systems"],
  },
  {
    id: "surepath-labs",
    company: "Surepath Labs Pvt. Ltd.",
    position: "Software Developer Trainee",
    location: "New Delhi, Delhi",
    startDate: "May 2025",
    endDate: "September 2025",
    current: false,
    logo: "/images/logos/spl-logo.png",
    description: "Designed and developed internal applications on the Clappia platform to streamline operations.",
    responsibilities: [
      "Built internal attendance apps, digital forms, and role-based daily task checklists on the Clappia platform, streamlining employee time tracking and reporting",
    ],
    technologies: ["Clappia", "No-Code Development", "Workflow Automation"],
  },
] as const;

// Skills organized by category
export const skills = {
  coursework: [
    { name: "Java", level: "Advanced", years: 3 },
    { name: "Python", level: "Advanced", years: 3 },
    { name: "C/C++", level: "Advanced", years: 4 },
    { name: "JavaScript", level: "Advanced", years: 3 },
    { name: "DSA (Data Structures & Algorithms)", level: "Advanced", years: 3 },
    { name: "OOPs (Object-Oriented Programming)", level: "Advanced", years: 3 },
  ],
  frontend: [
    { name: "Next.js", level: "Advanced", years: 2 },
    { name: "React", level: "Advanced", years: 3 },
    { name: "TypeScript", level: "Advanced", years: 2 },
    { name: "HTML5", level: "Expert", years: 4 },
    { name: "CSS3", level: "Advanced", years: 4 },
    { name: "Tailwind CSS", level: "Advanced", years: 2 },
    { name: "Shadcn UI", level: "Advanced", years: 1 },
    { name: "Motion", level: "Advanced", years: 2 },
    { name: "Zustand", level: "Advanced", years: 1 },
  ],
  mobile: [
    { name: "React Native", level: "Advanced", years: 1 },
    { name: "Expo", level: "Advanced", years: 1 },
    { name: "Reanimated", level: "Advanced", years: 1 },
    { name: "WidgetKit", level: "Intermediate", years: 1 },
  ],
  backend: [
    { name: "Node.js", level: "Advanced", years: 3 },
    { name: "Express.js", level: "Advanced", years: 3 },
    { name: "REST APIs", level: "Advanced", years: 3 },
  ],
  database: [
    { name: "MongoDB", level: "Advanced", years: 3 },
    { name: "PostgreSQL", level: "Advanced", years: 2 },
    { name: "Prisma", level: "Advanced", years: 2 },
    { name: "Redis", level: "Intermediate", years: 1 },
  ],
  tools: [
    { name: "Git", level: "Advanced", years: 3 },
    { name: "Postman", level: "Advanced", years: 3 },
    { name: "Firebase", level: "Advanced", years: 2 },
    { name: "Linux", level: "Intermediate", years: 2 },
    { name: "Selenium", level: "Intermediate", years: 1 },
    { name: "Playwright", level: "Intermediate", years: 1 },
  ],
  other: [
    { name: "Web3", level: "Intermediate", years: 1 },
    { name: "Blockchain", level: "Beginner", years: 1 },
    { name: "Problem Solving", level: "Advanced", years: 4 },
    { name: "No-Code Development (Clappia)", level: "Intermediate", years: 1 },
  ],
} as const;

// All skills as a flat array (for metadata/SEO)
export const allSkills = [
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Node.js",
  "Express.js",
  "MongoDB",
  "PostgreSQL",
  "Prisma",
  "Redis",
  "Playwright",
  "HTML5",
  "CSS3",
  "Tailwind CSS",
  "Shadcn UI",
  "Git",
  "Postman",
  "Linux",
  "Selenium",
  "REST APIs",
  "Python",
  "C/C++",
  "DSA",
  "OOPs",
  "Java",
  "React Native",
  "Expo",
  "Reanimated",
  "Zustand",
  "WidgetKit",
  "Firebase",
  "Motion",
  "Web Development",
  "Software Engineering",
  "Full Stack Development",
  "Web3",
  "Blockchain",
] as const;

// Projects
// Optional fields: buttonText and buttonUrl can be added to customize the card button
// If not provided, the default GitHub button will be shown
export const projects = [
  {
    id: "project-cineshot",
    title: "CineShot",
    category: "Product Film Generator",
    description: "Point CineShot at a URL and get a product film of your live UI. It shoots several takes and you choose one. Open source, and it runs on your own machine.",
    longDescription: "CineShot is an open source command-line tool that turns a live page into a short product film. It opens the page in headless Chrome, plans the shots, films several takes in different styles and shows them side by side so you can choose one. Everything renders on your own machine or in your own GitHub account.",
    image: "/images/projects/cineshot.webp",
    technologies: ["Node.js", "Playwright", "FFmpeg", "Next.js", "Tailwind CSS", "Motion"],
    githubUrl: "https://github.com/BearerOP/cineshot",
    liveUrl: "https://cineshot.bearerop.in",
    featured: true,
    status: "completed",
    startDate: "2026-12",
    endDate: "2026-12",
    highlights: [
      "Films a live URL with no hand-written script",
      "Several takes per run, chosen side by side",
      "Published on npm",
    ],
  },
  {
    id: "project-7",
    title: "Avadhi",
    category: "Uptime Monitoring Platform",
    description: "Checks pages, ports and DNS records as often as every minute, alerts the team until someone acknowledges, and keeps public status pages.",
    longDescription: "Avadhi is an uptime monitoring platform for teams. It checks sites, APIs, ports and DNS records as often as every minute, splits each response time by connection phase, opens an incident when a service goes down, and alerts one level after another by email, Slack, Discord or webhook until someone acknowledges. Organizations, teams and roles decide who sees and changes what.",
    image: "/images/projects/avadhi.webp",
    technologies: ["Next.js", "Express", "PostgreSQL", "Redis", "Prisma", "TypeScript", "Tailwind CSS", "Motion"],
    githubUrl: "https://github.com/BearerOP/avadhi",
    liveUrl: "https://avadhi.bearerop.in/",
    featured: true,
    status: "completed",
    startDate: "2025-06",
    endDate: "2026-12",
    highlights: [
      "HTTP, keyword, TCP and DNS checks from a Redis Streams queue",
      "Incidents that escalate until someone acknowledges",
      "Organizations, teams and role-based access",
    ],
  },
  {
    id: "project-1",
    title: "Elara",
    category: "Your AI Fashion Stylist",
    description: "Elara is a fashion styling application that helps users discover their personal style through an engaging onboarding experience. The platform includes a Try-on feature with interactive card swiping, style preferences, and a chat interface for personalized fashion recommendations.",
    longDescription: "Elara is a fashion styling application that helps users discover their personal style through an engaging onboarding experience. The platform includes a multi-step onboarding flow with interactive card swiping, style preferences, and a chat interface for personalized fashion recommendations.",
    image: "/images/projects/elara-web.webp",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", " Motion"],
    githubUrl: "https://github.com/BearerOP/elara",
    liveUrl: "https://joinelara.com",
    featured: true,
    status: "completed",
    startDate: "2024-01",
    endDate: "2024-03",
    highlights: [
      "Modern and Clean UI design with enhanced user experience",
    ],
  },
  {
    id: "project-query",
    title: "Query",
    category: "Second Brain AI",
    description: "Saves your links, and finds them again by what you remember of them rather than their exact words.",
    longDescription: "Query is a second brain for links. It reads each page you save, uses Gemini to extract its details, with Groq as a fallback, and stores a Cohere embedding in Qdrant, so a search matches what a page is about and not only its words.",
    image: "/images/projects/query.webp",
    technologies: ["React", "Express", "Qdrant", "Gemini", "Cohere", "MongoDB", "TypeScript", "Tailwind CSS", "Motion"],
    githubUrl: "https://github.com/BearerOP/brainly-v2",
    liveUrl: "https://query.bearerop.in",
    featured: true,
    status: "completed",
    startDate: "2024-05",
    endDate: "2024-07",
    highlights: [
      "Semantic search over saved links with Qdrant",
      "Metadata extraction with Gemini, and Groq as a fallback",
    ],
  },
  {
    id: "project-2",
    title: "Figma Designs",
    category: "Some of my design stuff",
    description: "Some of my design stuff",
    longDescription: "Some of my design stuff",
    image: "/images/projects/figma.webp",
    technologies: ["Figma"],
    githubUrl: "https://dub.sh/figma-builds",
    liveUrl: "https://dub.sh/figma-builds",
    buttonText: "View Design Sheet", // Custom button text
    buttonUrl: "https://dub.sh/figma-builds", // Custom button URL
    featured: true,
    status: "completed",
    startDate: "2024-01",
    endDate: "2024-03",
    highlights: [
      "Modern and Clean UI design with enhanced user experience",
    ],
  },
  {
    id: "project-4",
    title: "Vraksh",
    category: "Link-in-bio web",
    description: "A comprehensive link-in-bio web application that allows users to create personalized landing pages with multiple links.",
    longDescription: "Vraksh is a modern link-in-bio platform that enables users to consolidate all their important links in one place. Built with Next.js and featuring a clean, responsive design.",
    image: "/images/projects/vraksh.webp",
    technologies: ["Next.js", "React", "Express", "MongoDB", "TypeScript", "Tailwind CSS"],
    githubUrl: "https://github.com/BearerOP/vraksh-project",
    liveUrl: "https://vraksh.bearerop.in/",
    featured: true,
    status: "completed",
    startDate: "2024-01",
    endDate: "2024-03",
    highlights: [
      "Links that reorder by drag, with a live mobile preview",
      "Custom themes, backgrounds and typography",
      "Sign-in with Google and GitHub",
    ],
  },
  {
    id: "project-split",
    title: "Split",
    category: "Image tool",
    description: "Cuts one wide image into two, three or four parts that read as a single continuous picture in a multi-image post. Runs entirely in the browser; nothing is uploaded.",
    longDescription: "Split cuts one wide image into two, three or four parts that read as a single continuous picture in a multi-image post. Choose the part shape, drag the crop and the seams, put a backdrop behind the image, and see what each format will weigh before downloading. Everything happens on a canvas in the browser, so the image never leaves the device.",
    image: "/images/projects/split.webp",
    technologies: ["Next.js", "TypeScript", "Canvas", "Tailwind CSS"],
    githubUrl: "https://github.com/BearerOP/next-portfolio",
    liveUrl: "/split",
    featured: true,
    status: "completed",
    startDate: "2026-11",
    endDate: "2026-11",
    highlights: [
      "Runs entirely in the browser; nothing is uploaded",
    ],
  },
  {
    id: "project-3",
    title: "Yukti",
    category: "Opinion Trading App (Solana)",
    description: "A mobile prediction market on Solana: create Yes/No polls and bet SOL, with an automated market maker repricing the odds as bets come in.",
    longDescription: "Yukti is a mobile prediction market where users create Yes/No polls and bet SOL. An automated market maker reprices the odds as bets come in, and an Anchor program holds the funds in escrow and settles payouts on-chain. An Express and PostgreSQL API sends live updates over Socket.io.",
    image: "/images/projects/yukti.webp",
    technologies: ["React Native", "Expo", "Solana", "Anchor", "Express", "PostgreSQL", "Prisma", "Socket.io", "TypeScript", "Tailwind CSS", "Docker"],
    githubUrl: "https://github.com/BearerOP/projekt-yukti",
    liveUrl: "https://yukti.bearerop.in",
    featured: true,
    status: "completed",
    startDate: "2024-01",
    endDate: "2024-03",
    highlights: [
      "Automated market maker that reprices odds",
      "Anchor program with escrow and on-chain payouts",
      "Live updates over Socket.io",
    ],
  },
  {
    id: "project-5",
    title: "GyanSagar",
    category: "Learning Management System",
    description: "A learning platform where instructors sell courses and students buy them, with a role-based dashboard and Razorpay payments.",
    longDescription: "GyanSagar is a comprehensive LMS platform that enables educators to create, manage, and deliver online courses. Features include course creation, student enrollment, progress tracking, and assessments.",
    image: "/images/projects/gyansagar.webp",
    technologies: ["React", "Node.js", "Express", "MongoDB", "JWT"],
    githubUrl: "https://github.com/BearerOP/gyansagar-client.git",
    liveUrl: "https://gyansagar.bearerop.in/",
    featured: true,
    status: "completed",
    startDate: "2023-08",
    endDate: "2023-12",
    highlights: [
      "Course creation and management system",
      "User authentication and role-based access",
      "Progress tracking and certificates",
    ],
  },
  {
    id: "project-6",
    title: "MagicUI Template",
    category: "Startup Website Clone",
    description: "A pixel-perfect clone of MagicUI startup landing page template.",
    longDescription: "Recreated the MagicUI startup template with modern animations and responsive design. Features smooth scrolling, animated components, and optimized performance.",
    image: "/images/projects/magicui-template.webp",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Framer Motion"],
    githubUrl: "https://github.com/BearerOP/startup-landing-page-nextjs",
    liveUrl: "https://startup-template.bearerop.in/",
    featured: false,
    status: "completed",
    startDate: "2024-02",
    endDate: "2024-02",
    highlights: [
      "Pixel-perfect design implementation",
      "Smooth animations with Framer Motion",
      "Fully responsive across all devices",
    ],
  },
  {
    id: "project-8",
    title: "Dhanam",
    category: "Web3 Wallet",
    description: "A crypto wallet manager: generate a wallet or import a recovery phrase, then show, hide and copy its keys.",
    longDescription: "Dhanam is a crypto wallet manager. It generates a wallet or imports one from a recovery phrase, and has show, hide and copy controls for the private and public keys.",
    image: "/images/projects/dhanam.webp",
    technologies: ["Next.js", "TypeScript", "Web3.js", "Tailwind CSS"],
    githubUrl: "https://github.com/bearerOP/dhanam",
    liveUrl: "https://dhanam.bearerop.in/",
    featured: true,
    status: "completed",
    startDate: "2024-03",
    endDate: "2024-05",
    highlights: [
      "Wallet generation",
      "Recovery phrase import",
      "Show, hide and copy controls for keys",
    ],
  },
  {
    id: "project-9",
    title: "Swasthya",
    category: "Health & Fitness Monitoring System",
    description: "Backend API for health and fitness tracking application.",
    longDescription: "Swasthya provides a robust backend system for tracking health metrics, workout plans, and nutrition. Built with scalability and security in mind.",
    image: "/images/projects/swasthya.webp",
    technologies: ["Node.js", "Express", "MongoDB", "JWT", "REST APIs"],
    githubUrl: "https://github.com/BearerOP/Swasthya-backend",
    liveUrl: "",
    featured: false,
    status: "completed",
    startDate: "2023-06",
    endDate: "2023-08",
    highlights: [
      "RESTful API with comprehensive endpoints",
      "Secure authentication system",
      "Data validation and error handling",
    ],
  },
  {
    id: "project-10",
    title: "FoodPlanet",
    category: "Food Order & Delivery App",
    description: "Backend system for food ordering and delivery platform.",
    longDescription: "FoodPlanet backend handles restaurant management, order processing, delivery tracking, and payment integration for a food delivery platform.",
    image: "/images/projects/foodplanet.webp",
    technologies: ["Node.js", "Express", "MongoDB", "Stripe", "Socket.io"],
    githubUrl: "https://github.com/BearerOP/food-delivery-app",
    liveUrl: "https://www.youtube.com/watch?v=oRNMadW335g",
    featured: true,
    status: "completed",
    startDate: "2023-04",
    endDate: "2023-06",
    highlights: [
      "Real-time order tracking",
      "Payment gateway integration",
      "Restaurant and menu management",
    ],
  },

  // {
  //   id: "project-8",
  //   title: "Slug",
  //   category: "URL Shortener",
  //   description: "Fast and reliable URL shortening service with analytics.",
  //   longDescription: "Slug is a URL shortener that provides custom short links with detailed analytics. Features include click tracking, geographic data, and QR code generation.",
  //   image: "https://firebasestorage.googleapis.com/v0/b/theslugproject.appspot.com/o/portfolio%2Fslug.jpg?alt=media&token=adb0c27d-2a2d-4795-8127-5d0c13cd615e",
  //   technologies: ["React", "Node.js", "MongoDB", "Express", "QR Code"],
  //   githubUrl: "https://github.com/bearerOP/TheSlugProject",
  //   liveUrl: "https://theslug.netlify.app",
  //   featured: false,
  //   status: "completed",
  //   startDate: "2023-02",
  //   endDate: "2023-03",
  //   highlights: [
  //     "Custom short URL generation",
  //     "Click analytics and tracking",
  //     "QR code generation for links",
  //   ],
  // },
  {
    id: "project-9",
    title: "OTP Generation Package",
    category: "NPM Package",
    description: "An npm package with 3,700+ downloads that generates one-time passwords with configurable length, digits, letter case and special characters.",
    longDescription: "A lightweight and secure OTP generation package published on NPM. Supports various configurations including length, expiry, and character sets.",
    image: "/images/projects/otp-generation.webp",
    technologies: ["TypeScript", "Node.js", "NPM"],
    githubUrl: "https://github.com/BearerOP/otp-generation-package",
    liveUrl: "https://www.npmjs.com/package/otp-generation",
    featured: false,
    status: "completed",
    startDate: "2023-01",
    endDate: "2023-01",
    highlights: [
      "Published on NPM registry",
      "Fully typed with TypeScript",
      "Customizable OTP generation",
    ],
  },
] as const;

// Get featured projects only
export const featuredProjects = projects.filter(project => project.featured);

// Certifications
export const certifications = [
  {
    id: "cert-1",
    name: "Software Engineer Intern Certificate",
    issuer: "HackerRank",
    issueDate: "2024",
    expiryDate: null,
    credentialId: null,
    url: "https://www.hackerrank.com/certificates",
    description: "Certificate for completing Software Engineer Intern assessment",
  },
  {
    id: "cert-2",
    name: "REST API (Intermediate)",
    issuer: "HackerRank",
    issueDate: "2024",
    expiryDate: null,
    credentialId: null,
    url: "https://www.hackerrank.com/certificates",
    description: "Certificate for REST API intermediate level assessment",
  },
] as const;

// Hackathons & Achievements
export const achievements = [
  {
    id: "achievement-1",
    title: "Krieyeta 3.0 - Top 5 Finalist",
    description: "Top 5 finalist in project management and health tech innovation at Krieyeta 3.0 hackathon",
    date: "2024",
    icon: "trophy",
    category: "Hackathon",
    url: "https://krieyeta.com", // Update with actual URL
  },
  {
    id: "achievement-2",
    title: "Indo-Malaysian GDSC Hack",
    description: "Contributed innovative solutions for sustainable development goals at Indo-Malaysian GDSC Hackathon",
    date: "2024",
    icon: "code",
    category: "Hackathon",
    url: "https://gdsc.community.dev/", // Update with actual URL
  },
  {
    id: "achievement-3",
    title: "Published NPM Package",
    description: "Published 'otp-generation' package on NPM with 3,700+ downloads",
    date: "2023",
    icon: "package",
    category: "Development",
  },
  {
    id: "achievement-4",
    title: "Built 15+ Full Stack Projects",
    description: "Developed and deployed multiple full-stack applications across various domains including LMS, Web3, API Monitoring, and more",
    date: "2021-2025",
    icon: "rocket",
    category: "Development",
  },
] as const;

// Languages
export const languages = [
  { name: "English", proficiency: "Professional Working Proficiency" },
  { name: "Hindi", proficiency: "Native or Bilingual Proficiency" },
] as const;

// Interests/Hobbies
export const interests = [
  "Web Development",
  "Open Source",
  "Blockchain Technology",
  "UI/UX Design",
  "Tech Blogging",
  "Problem Solving",
] as const;

// Testimonials (Optional - for future use)
export const testimonials = [
  {
    id: "testimonial-1",
    name: "Client Name",
    position: "CEO, Company Name",
    company: "Company Name",
    content: "Ankit delivered an exceptional product. His attention to detail and technical expertise made our project a success.",
    avatar: "/images/testimonials/client1.jpg",
    rating: 5,
  },
  // Add more testimonials as needed
] as const;

// Statistics (for homepage/about)
export const stats = {
  yearsOfExperience: 1,
  projectsCompleted: 15,
  happyClients: 10,
  technologiesMastered: 20,
  githubRepos: 50,
  npmDownloads: 3700,
} as const;

// SEO/Metadata
export const seoData = {
  title: "Ankit Yadav - Full Stack Developer Portfolio",
  description: "Discover the diverse skills and projects of Ankit Yadav, an experienced full stack developer proficient in web development, software engineering, and more.",
  keywords: allSkills,
  ogImage: "/images/ankit-lotus-sage-green.png",
  twitterCard: "summary_large_image",
} as const;

// ============================================================================
// TYPE EXPORTS (for TypeScript type safety)
// ============================================================================

export type PersonalInfo = typeof personalInfo;
export type ContactInfo = typeof contactInfo;
export type SocialLink = typeof socialLinks[number];
export type Education = typeof education[number];
export type WorkExperience = typeof workExperience[number];
export type Skill = typeof skills.frontend[number];
export type Project = typeof projects[number];
export type Certification = typeof certifications[number];
export type Achievement = typeof achievements[number];
export type Language = typeof languages[number];
export type Testimonial = typeof testimonials[number];
/** A direct download of the same file, or `undefined` until the link above is set. */
export const resumeDownloadUrl = resumeFileId
  ? `https://drive.google.com/uc?export=download&id=${resumeFileId}`
  : undefined;
