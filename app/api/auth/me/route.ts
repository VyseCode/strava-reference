import { fail, handleError, ok } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { getViewer } from "@/lib/viewer";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const viewer = await getViewer();
    if (!viewer) return fail("Session expired", 401);
    return ok({ user: viewer });
  } catch (error) {
    return handleError(error);
  }
}
