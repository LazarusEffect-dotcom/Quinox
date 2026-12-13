import type { Metadata } from "next";
import { TasksExplorer } from "@/components/quinox/tasks-explorer";

export const metadata: Metadata = {
  title: "Tasks Explorer",
  description:
    "Search, filter, and inspect all 8 Docker-validated Harbor 0.25.0 coding benchmark tasks generated for colinhacks/zod v4.6.7.",
};

export default function TasksPage() {
  return <TasksExplorer />;
}
