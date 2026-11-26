import { cookies } from "next/headers";
import { fail, handleError, ok } from "@/lib/api";
import { SESSION_COOKIE } from "@/lib/auth";
import { getSession } from "@/lib/auth";

export async function POST() {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE);
    return ok({ signedOut: true });
  } catch (error) {
    return handleError(error);
  }
}
