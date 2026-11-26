"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  ChartIcon,
  LogoutIcon,
  MountainIcon,
  PlusIcon,
  RouteIcon,
  SearchIcon,
  TrophyIcon,
  UserIcon,
} from "@/components/Icons";
import type { Viewer } from "@/lib/viewer";

const links = [
  { href: "/feed", label: "Feed", icon: RouteIcon },
  { href: "/activities/new", label: "Log activity", icon: PlusIcon },
  { href: "/segments", label: "Segments", icon: MountainIcon },
  { href: "/challenges", label: "Challenges", icon: TrophyIcon },
  { href: "/dashboard", label: "Training", icon: ChartIcon },
  { href: "/search", label: "Search", icon: SearchIcon },
];

export function AppShell({ viewer, children }: { viewer: Viewer | null; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function logout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[236px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-mist bg-card px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-clay text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 18 12 5l7 13" />
              <path d="M8.5 18 12 11l3.5 7" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-[0.2em] uppercase">Waypoint</span>
        </Link>
        <nav aria-label="Sidebar" className="flex flex-col gap-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== "/feed" && pathname.startsWith(`${href}/`));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition ${
                  active ? "bg-pine/10 font-semibold text-pine" : "text-muted hover:bg-paper hover:text-ink"
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-mist pt-4">
          {viewer ? (
            <>
              <Link
                href={`/athletes/${viewer.id}`}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-paper"
              >
                <Avatar hue={viewer.avatarHue} name={viewer.name} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-ink">{viewer.name}</span>
                  <span className="block truncate text-xs text-muted">View profile</span>
                </span>
              </Link>
              <button
                type="button"
                onClick={logout}
                disabled={signingOut}
                className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted hover:bg-paper hover:text-ink disabled:opacity-50"
              >
                <LogoutIcon className="h-5 w-5" />
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </>
          ) : (
            <Link href="/login" className="block rounded-md bg-pine px-3 py-2 text-center text-sm font-semibold text-white">
              Sign in
            </Link>
          )}
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-mist bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-clay text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M5 18 12 5l7 13" />
                <path d="M8.5 18 12 11l3.5 7" />
              </svg>
            </span>
            <span className="text-sm font-semibold tracking-[0.18em] uppercase">Waypoint</span>
          </Link>
          {viewer ? (
            <Link href={`/athletes/${viewer.id}`} aria-label="Your profile">
              <Avatar hue={viewer.avatarHue} name={viewer.name} />
            </Link>
          ) : (
            <Link href="/login" className="text-sm font-semibold text-pine">Sign in</Link>
          )}
        </header>
        <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-9">{children}</main>
        <nav aria-label="Mobile navigation" className="fixed right-0 bottom-0 left-0 z-30 flex justify-around border-t border-mist bg-card px-2 py-2 lg:hidden">
          {links.slice(0, 5).map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 rounded px-2 py-1 text-[10px] ${active ? "text-pine" : "text-muted"}`}
              >
                <Icon className="h-5 w-5" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="h-16 lg:hidden" />
      </div>
    </div>
  );
}

export function Avatar({ hue, name, size = "md" }: { hue: number; name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
  const dimension = size === "lg" ? "h-16 w-16 text-xl" : size === "sm" ? "h-7 w-7 text-[10px]" : "h-9 w-9 text-xs";
  return (
    <span
      className={`flex ${dimension} shrink-0 items-center justify-center rounded-full font-semibold text-white`}
      style={{ backgroundColor: `hsl(${hue} 38% 34%)` }}
      aria-label={name}
    >
      {initials}
    </span>
  );
}

export function SignInPrompt() {
  return (
    <div className="rounded-xl border border-mist bg-card p-8 text-center">
      <UserIcon className="mx-auto h-8 w-8 text-pine" />
      <h2 className="mt-3 text-lg font-semibold text-ink">Sign in to continue</h2>
      <p className="mt-1 text-sm text-muted">Your training log is waiting.</p>
      <Link href="/login" className="mt-5 inline-block rounded-md bg-pine px-5 py-2.5 text-sm font-semibold text-white hover:bg-pine-dark">
        Sign in
      </Link>
    </div>
  );
}
