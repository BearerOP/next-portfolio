import { ArrowUpRight } from "lucide-react";
import { ShadcnIcon } from "@/components/brand-icons";
import { Button, Panel, PanelSection } from "@/components/ds";
import { REGISTRY } from "./registry";

/** Where the crafts are listed outside this site, at the foot of the index. */
export function RegistryNote() {
  return (
    <Panel label="Trusted registry" meta="shadcn/ui">
      <PanelSection className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-9 shrink-0 items-center justify-center border border-line-strong">
            <ShadcnIcon className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="font-sans text-sm font-semibold">{REGISTRY.namespace} is in the shadcn/ui directory</p>
            <p className="mt-1 text-xs text-muted-foreground">The shadcn CLI finds these crafts by name, with nothing to set up.</p>
          </div>
        </div>
        <Button href={REGISTRY.directory} size="sm" icon={<ArrowUpRight className="size-4" />}>
          View listing
        </Button>
      </PanelSection>
    </Panel>
  );
}
