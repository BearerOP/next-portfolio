"use client";

import { Check, ChevronDown, Copy, FileText, Share } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ChatGPTIcon, ClaudeIcon, CursorIcon, GrokIcon, SciraIcon, V0Icon, XIcon } from "@/components/brand-icons";
import { Button, IconSwap, Menu, type MenuItem } from "@/components/ds";
import { GithubMark } from "@/components/github-mark";
import { shareItems } from "@/components/share-items";
import { siteUrl } from "@/lib/site";
import type { CraftEntry } from "./catalog";
import { craftMarkdown } from "./markdown";

const REPOSITORY_ROOT = "https://github.com/BearerOP/next-portfolio/blob/master";
const REPOSITORY = `${REPOSITORY_ROOT}/src/components/craft`;
/** How long "Copied" stays before the button reads "Copy page" again. */
const COPIED_MS = 1500;

/**
 * What can be done with a craft besides reading it: copy the whole page as
 * Markdown, open it somewhere else (its source, or an assistant already
 * pointed at its Markdown), and share its link.
 */
export function CraftActions({ entry }: { entry: CraftEntry }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const page = `${siteUrl}/craft/${entry.id}`;
  const markdown = `${page}/md`;
  // What an assistant is asked when the page is opened in it
  const prompt = encodeURIComponent(
    `Read ${markdown} and help me use the ${entry.name} component in my project.`
  );

  const copy = () => {
    navigator.clipboard.writeText(craftMarkdown(entry, page)).then(
      () => {
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
      },
      () => toast("Could not copy the page")
    );
  };

  const openIn: MenuItem[] = [
    { label: "View as Markdown", icon: <FileText className="size-4" />, href: `/craft/${entry.id}/md` },
    { label: "Open in GitHub", icon: <GithubMark className="size-4" />, href: `${entry.sourceFile.includes("/") ? REPOSITORY_ROOT : REPOSITORY}/${entry.sourceFile}` },
    ...(entry.xPost ? [{ label: "View the post on X", icon: <XIcon className="size-4" />, href: entry.xPost }] : []),
    { label: "Open in v0", icon: <V0Icon className="size-4" />, href: `https://v0.dev/?q=${prompt}` },
    { label: "Open in ChatGPT", icon: <ChatGPTIcon className="size-4" />, href: `https://chatgpt.com/?hints=search&q=${prompt}` },
    { label: "Open in Claude", icon: <ClaudeIcon className="size-4" />, href: `https://claude.ai/new?q=${prompt}` },
    { label: "Open in Cursor", icon: <CursorIcon className="size-4" />, href: `https://cursor.com/link/prompt?text=${prompt}` },
    { label: "Open in Grok", icon: <GrokIcon className="size-4" />, href: `https://grok.com/?q=${prompt}` },
    { label: "Open in Scira AI", icon: <SciraIcon className="size-4" />, href: `https://scira.ai/?q=${prompt}` },
  ];

  return (
    <div className="flex items-center gap-2">
      {/* Two halves of one control: the action, and the other places it can go */}
      <div className="flex items-center">
        <Button size="sm" onClick={copy} icon={<IconSwap name={copied ? "check" : "copy"}>{copied ? <Check className="size-4" /> : <Copy className="size-4" />}</IconSwap>}>
          {copied ? "Copied" : "Copy page"}
        </Button>
        <div className="-ml-px flex">
          <Menu
            label={`Open ${entry.name} elsewhere`}
            icon={<ChevronDown className="size-4" />}
            variant="secondary"
            items={openIn}
          />
        </div>
      </div>
      <Menu
        label={`Share ${entry.name}`}
        icon={<Share className="size-4" />}
        variant="secondary"
        items={shareItems({
          url: page,
          title: entry.name,
          text: `${entry.name}: ${entry.description.replace(/\.?$/, ".")}`,
        })}
      />
    </div>
  );
}
