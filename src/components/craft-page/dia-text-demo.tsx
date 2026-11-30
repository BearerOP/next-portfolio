import { DiaText } from "@/components/craft/dia-text";

const lines = ["Design engineering", "Details, on purpose", "Built end to end"] as const;

/** The Dia text sweep at headline size, cycling through a few lines. */
export function DiaTextDemo() {
  return (
    <div data-dia-demo className="flex min-h-64 w-full items-center justify-center p-8 text-center">
      <DiaText text={lines} loop className="font-sans text-4xl font-semibold tracking-tight md:text-6xl" />
    </div>
  );
}
