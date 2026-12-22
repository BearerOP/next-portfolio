"use client";

import { Check, Terminal } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, IconSwap } from "@/components/ds";

const COMMAND = "npm i -g ankit-cli && ankit";

export function CopyCommand() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(COMMAND);
      setCopied(true);
      toast.success("Command copied", { description: "Run it in your terminal." });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy the command. Try again.");
    }
  };

  return (
    <Button
      onClick={copy}
      aria-label="Copy install command"
      dataAttributes={{ "data-sound": "copy" }}
      icon={
        // The icon swap is the confirmation
        <IconSwap name={copied ? "check" : "terminal"}>
          {copied ? <Check className="size-4" /> : <Terminal className="size-4" />}
        </IconSwap>
      }
    >
      npx ankit
    </Button>
  );
}
