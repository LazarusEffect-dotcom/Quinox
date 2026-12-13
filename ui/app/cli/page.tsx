import type { Metadata } from "next";
import { CliWorkbench } from "@/components/quinox/cli-workbench";

export const metadata: Metadata = {
  title: "CLI Workbench & API",
  description:
    "Interactive Quinox CLI command builder with real flag validation and live local POST /api/v1/tasks blind-evaluation publish receiver.",
};

interface CliPageProps {
  searchParams: Promise<{ cmd?: string }>;
}

export default async function CliPage({ searchParams }: CliPageProps) {
  const params = await searchParams;
  return <CliWorkbench initialCmdId={params.cmd} />;
}
