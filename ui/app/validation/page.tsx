import type { Metadata } from "next";
import { ValidationDashboard } from "@/components/quinox/validation-dashboard";

export const metadata: Metadata = {
  title: "Harbor Validation Matrix",
  description:
    "Auditable Harbor 0.25.0 Docker validation evidence across all 8 Zod tasks: nop (0.0), oracle (1.0), semantic mutations (< 1.0), durations, and engineering audit log.",
};

export default function ValidationPage() {
  return <ValidationDashboard />;
}
