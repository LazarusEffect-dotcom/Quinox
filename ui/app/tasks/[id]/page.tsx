import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TASKS, getTaskById } from "@/lib/quinox-data";
import { TaskDetailView } from "@/components/quinox/task-detail-view";

interface TaskPageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return TASKS.map((task) => ({ id: task.id }));
}

export async function generateMetadata({
  params,
}: TaskPageProps): Promise<Metadata> {
  const { id } = await params;
  const task = getTaskById(id);
  if (!task) {
    return { title: "Task Not Found" };
  }
  return {
    title: `${task.id} — ${task.title}`,
    description: task.description,
  };
}

export default async function TaskDetailPage({ params }: TaskPageProps) {
  const { id } = await params;
  const task = getTaskById(id);

  if (!task) {
    notFound();
  }

  return <TaskDetailView task={task} />;
}
