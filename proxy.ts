import { NextResponse, type NextRequest } from "next/server";
import mongoose, { Types } from "mongoose";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { connectDB } from "@/lib/db";

const PROTECTED = ["/dashboard", "/settings", "/goals", "/activities/new"];

const RESOURCE_COLLECTIONS = {
  activities: "activities",
  segments: "segments",
  challenges: "challenges",
  athletes: "users",
} as const;

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const resource = /^\/(activities|segments|challenges|athletes)\/([0-9a-fA-F]{24})$/.exec(path);
  if (resource) {
    await connectDB();
    const db = mongoose.connection.db;
    const collection = RESOURCE_COLLECTIONS[resource[1] as keyof typeof RESOURCE_COLLECTIONS];
    if (db && !(await db.collection(collection).findOne({ _id: new Types.ObjectId(resource[2]) }, { projection: { _id: 1 } }))) {
      return new NextResponse("Not Found", { status: 404 });
    }
  }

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
  matcher: [
    "/dashboard",
    "/settings",
    "/goals",
    "/activities/new",
    "/activities/:path*",
    "/segments/:path*",
    "/challenges/:path*",
    "/athletes/:path*",
  ],
};
