import { contactInfo } from "@/lib/resume";

export interface GithubProfile {
  followers: number;
  following: number;
  repositories: number;
}

/** A day: the figures on a hover card do not need to be fresher. */
const KEPT_SECONDS = 60 * 60 * 24;

/**
 * The public figures of the GitHub account in `contactInfo`, for its hover
 * card in the profile. Read when the page is built; `null` when GitHub does
 * not answer, and the card then shows no figures.
 */
export async function getGithubProfile(): Promise<GithubProfile | null> {
  const login = contactInfo.github.split("/").filter(Boolean).pop();
  if (!login) return null;
  const token = process.env.GITHUB_TOKEN;
  try {
    const response = await fetch(`https://api.github.com/users/${login}`, {
      headers: {
        Accept: "application/vnd.github+json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      next: { revalidate: KEPT_SECONDS },
    });
    if (!response.ok) return null;
    const user = await response.json();
    if (typeof user.followers !== "number") return null;
    return { followers: user.followers, following: user.following, repositories: user.public_repos };
  } catch {
    return null;
  }
}
