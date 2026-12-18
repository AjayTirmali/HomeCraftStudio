import { redirect } from "next/navigation";
import { listAllProjects } from "@/lib/database/projectService";

export const dynamic = "force-dynamic";

export default async function EditorRootPage() {
  const projects = await listAllProjects();
  if (projects[0]) {
    redirect(`/editor/${projects[0].id}`);
  }
  redirect("/dashboard");
}
