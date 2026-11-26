import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { rateLimit } from "@/lib/rate-limit";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

export function handleError(error: unknown) {
  if (error instanceof ZodError) {
    return fail(error.issues[0]?.message ?? "Invalid input", 400);
  }
  if (error instanceof SyntaxError) {
    return fail("Invalid JSON body", 400);
  }
  if (isDuplicateKey(error)) {
    return fail("That record already exists", 409);
  }
  console.error("[api] unexpected error:", error);
  return fail("Something went wrong. Please try again.", 500);
}

export async function readJson(request: Request, maxBytes = 1024 * 1024): Promise<unknown> {
  const declared = request.headers.get("content-length");
  if (declared && Number(declared) > maxBytes) {
    throw new RangeError("Request body is too large");
  }
  const text = await request.text();
  if (text.length > maxBytes) {
    throw new RangeError("Request body is too large");
  }
  if (!text.trim()) return {};
  return JSON.parse(text);
}

export function clampPagination(
  rawLimit: string | null,
  rawCursor?: string | null,
): { limit: number; cursor?: string } {
  const parsed = Number(rawLimit ?? 20);
  const limit = Number.isFinite(parsed)
    ? Math.min(Math.max(Math.trunc(parsed), 1), 100)
    : 20;
  const cursor = rawCursor && rawCursor.trim() ? rawCursor.trim() : undefined;
  return cursor ? { limit, cursor } : { limit };
}

export function limitPublic(
  request: Request,
  name: string,
  limit = 20,
  windowMs = 10 * 60 * 1000,
): NextResponse | null {
  const result = rateLimit(`${name}:${clientKey(request)}`, limit, windowMs);
  if (result.allowed) return null;
  return NextResponse.json(
    { error: `Too many requests. Try again in ${result.retryAfterS}s.` },
    { status: 429, headers: { "Retry-After": String(result.retryAfterS) } },
  );
}

export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim().slice(0, 64);
  return request.headers.get("x-real-ip")?.slice(0, 64) || "local";
}
