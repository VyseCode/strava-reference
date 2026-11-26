"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { SearchIcon } from "@/components/Icons";

export function FeedFilters({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const current = useSearchParams();
  const [query, setQuery] = useState(current.get("q") ?? "");

  function update(key: string, value: string) {
    const params = new URLSearchParams(current.toString());
    if (!value || value === "feed" || value === "newest" || value === "all") {
      params.delete(key);
    } else {
      params.set(key, value);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        update("q", query.trim());
      }}
      className="flex flex-wrap items-end gap-3 rounded-xl border border-mist bg-card p-4"
    >
      <div className="min-w-[180px] flex-1">
        <label htmlFor="feed-q" className="mb-1.5 block text-[11px] font-semibold tracking-wide text-muted uppercase">
          Find an activity
        </label>
        <div className="flex items-center gap-2 rounded-md border border-mist bg-white px-3">
          <SearchIcon className="h-4 w-4 text-muted" />
          <input
            id="feed-q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Title or keyword"
            className="w-full bg-transparent py-2.5 text-sm outline-none"
          />
        </div>
      </div>
      {signedIn && (
        <label className="text-xs">
          <span className="mb-1.5 block font-semibold tracking-wide text-muted uppercase">Scope</span>
          <select
            value={current.get("scope") ?? "feed"}
            onChange={(event) => update("scope", event.target.value)}
            className="rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
          >
            <option value="feed">Everyone I can see</option>
            <option value="mine">My activities</option>
            <option value="following">People I follow</option>
          </select>
        </label>
      )}
      <label className="text-xs">
        <span className="mb-1.5 block font-semibold tracking-wide text-muted uppercase">Discipline</span>
        <select
          value={current.get("type") ?? "all"}
          onChange={(event) => update("type", event.target.value)}
          className="rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
        >
          {["all", "Run", "Ride", "Walk", "Hike", "Swim", "Workout"].map((type) => (
            <option key={type} value={type}>{type === "all" ? "All disciplines" : type}</option>
          ))}
        </select>
      </label>
      <label className="text-xs">
        <span className="mb-1.5 block font-semibold tracking-wide text-muted uppercase">Sort</span>
        <select
          value={current.get("sort") ?? "newest"}
          onChange={(event) => update("sort", event.target.value)}
          className="rounded-md border border-mist bg-white px-3 py-2.5 text-sm outline-none focus:border-pine"
        >
          <option value="newest">Newest</option>
          <option value="distance">Longest distance</option>
          <option value="duration">Longest time</option>
        </select>
      </label>
      <button type="submit" className="rounded-md bg-pine px-4 py-2.5 text-sm font-semibold text-white hover:bg-pine-dark">
        Apply
      </button>
    </form>
  );
}
