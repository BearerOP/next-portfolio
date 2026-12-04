"use client";

import { RotateCw } from "lucide-react";
import { Button } from "@/components/ds";

/**
 * Asks for the page again. The offline sheet is shown at the address the
 * visitor wanted, so a reload fetches that page once the network is back.
 */
export function Retry() {
  return (
    <Button icon={<RotateCw className="size-4" />} onClick={() => window.location.reload()}>
      Try again
    </Button>
  );
}
