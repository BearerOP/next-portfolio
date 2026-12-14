import { NextResponse } from "next/server";
import { getGithubProfile } from "@/lib/github-profile";

/** The GitHub account's public figures, for the Peek Card demo on /craft. `null` when GitHub does not answer. */
export async function GET() {
  return NextResponse.json(await getGithubProfile());
}
