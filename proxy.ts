import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";

const PROTECTED = ["/dashboard", "/settings", "/goals", "/activities/new"];

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const protectedPath =
    PROTECTED.includes(path) || (path.startsWith("/activities/") && path.endsWith("/edit"));
  if (!protectedPath) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;
  if (session) return NextResponse.next();

  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  login.searchParams.set("next", path);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/dashboard", "/settings", "/goals", "/activities/new", "/activities/:path*"],
};
