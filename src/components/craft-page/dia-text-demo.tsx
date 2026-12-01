import { DiaText } from "@/components/craft/dia-text";

// Instrument Serif, with one phrase of each line in italic: the sweep passes over both alike
const lines = [
  <>
    Design <em>engineering</em>
  </>,
  <>
    Details, <em>on purpose</em>
  </>,
  <>
    Built <em>end to end</em>
  </>,
];

/** The Dia text sweep at headline size, cycling through a few lines. */
export function DiaTextDemo() {
  return (
    <div data-dia-demo className="flex min-h-64 w-full items-center justify-center p-8 text-center">
      <DiaText text={lines} loop className="font-instrument text-5xl tracking-tight md:text-7xl" />
    </div>
  );
}
