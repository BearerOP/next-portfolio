import { contactInfo } from "@/lib/resume";

export interface GithubProfile {
  /** The name on the account, or the login when it has none. */
  name: string;
  login: string;
  /** The account's own picture, served by GitHub. */
  avatar: string;
  /** The account's bio; `null` when it has none, and the card shows no line. */
  bio: string | null;
  followers: number;
  following: number;
  repositories: number;
}

/** A day: the figures on a hover card do not need to be fresher. */
const KEPT_SECONDS = 60 * 60 * 24;

/**
 * The public profile and figures of the GitHub account in `contactInfo`, for its hover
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
    return {
      name: user.name || user.login,
      login: user.login,
      // Twice the card's 56px, so the first hover is not left waiting on a large picture
      avatar: `${user.avatar_url}${user.avatar_url.includes("?") ? "&" : "?"}s=112`,
      bio: user.bio || null,
      followers: user.followers,
      following: user.following,
      repositories: user.public_repos,
    };
  } catch {
    return null;
  }
}
