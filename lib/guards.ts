import { redirect } from "next/navigation";
import { getViewer, type Viewer } from "@/lib/viewer";

export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}
