import type { Metadata } from "next";
import { DataTable, PageFrame, Panel } from "@/components/ds";
import { Navbar } from "@/components/navbar";
import { Layouts } from "./layouts";

// A workbench, not a page of the site: kept out of search and the sitemap
export const metadata: Metadata = {
  title: "Prototype // Tactile Button",
  robots: { index: false, follow: false },
};

export default function Prototype() {
  return (
    <>
      <Navbar />
      <PageFrame petals="few">
        <main className="flex flex-col gap-6">
          <Panel label="Prototype // Tactile Button" meta="Not in Craft yet">
            <Layouts />
          </Panel>

          <Panel label="Reference // Props">
            <DataTable
              caption="Props of the tactile button"
              columns={["Prop", "Type", "Default"]}
              rows={[
                ["children", "ReactNode", "-"],
                ["className", "string", "-"],
                ["variant", '"default"', "default"],
                ["size", '"sm" | "md" | "lg"', "lg"],
                ["rounded", "boolean", "false"],
                ["flat", "boolean", "false"],
                ["loading", "boolean", "false"],
                ["success", "ReactNode", "-"],
                ["disabled", "boolean", "false"],
                ["iconStart, iconEnd", "ReactNode", "-"],
                ["render", "element", "-"],
              ]}
            />
          </Panel>
        </main>
      </PageFrame>
    </>
  );
}
