"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRightIcon } from "@/components/Icons";

type AuthFormProps = { mode: "login" | "register" };

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload = isRegister
      ? {
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        }
      : {
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="topo relative hidden flex-col justify-between overflow-hidden bg-pine-dark p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <BrandMark />
          <span className="text-sm font-semibold tracking-[0.2em] uppercase">Waypoint</span>
        </div>
        <div className="relative z-10 max-w-lg">
          <p className="mb-5 text-xs font-semibold tracking-[0.28em] text-white/60 uppercase">
            Field notes for motion
          </p>
          <h1 className="text-5xl leading-[1.05] font-semibold tracking-tight">
            Every mile
            <br />
            has a story.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-white/75">
            Log the work, find your segments, and watch the training picture take shape. No noise,
            just the numbers that matter.
          </p>
          <div className="mt-10 flex gap-10 border-t border-white/20 pt-6">
            <div>
              <p className="num text-2xl font-semibold">6</p>
              <p className="text-xs tracking-wide text-white/60 uppercase">Local segments</p>
            </div>
            <div>
              <p className="num text-2xl font-semibold">132</p>
              <p className="text-xs tracking-wide text-white/60 uppercase">Logged activities</p>
            </div>
            <div>
              <p className="num text-2xl font-semibold">24</p>
              <p className="text-xs tracking-wide text-white/60 uppercase">Athletes</p>
            </div>
          </div>
        </div>
        <svg viewBox="0 0 520 120" className="absolute right-0 bottom-0 w-full opacity-25" aria-hidden="true">
          <path d="M0 100 Q90 20 170 78 T340 40 T520 92" fill="none" stroke="white" strokeWidth="2" />
          <circle cx="170" cy="78" r="5" fill="white" />
          <circle cx="340" cy="40" r="5" fill="white" />
        </svg>
      </section>

      <section className="flex flex-col bg-paper px-5 py-8 sm:px-10 lg:px-16">
        <div className="flex items-center gap-3 lg:justify-end">
          <BrandMark />
          <span className="text-sm font-semibold tracking-[0.18em] uppercase lg:hidden">Waypoint</span>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md">
            <p className="mb-2 text-xs font-semibold tracking-[0.22em] text-clay uppercase">
              {isRegister ? "Start your logbook" : "Welcome back"}
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-ink">
              {isRegister ? "Create your account" : "Sign in to Waypoint"}
            </h2>
            <p className="mt-2 text-sm text-muted">
              {isRegister
                ? "A few details and your training log is ready."
                : "Pick up where your last session left off."}
            </p>

            <form
              onSubmit={submit}
              className="mt-8 space-y-4 rounded-xl border border-mist bg-card p-6 shadow-[0_10px_30px_-24px_rgba(23,37,33,0.5)] sm:p-7"
            >
              {isRegister && (
                <Field label="Full name" id="name" name="name" autoComplete="name" minLength={2} required />
              )}
              <Field label="Email" id="email" name="email" type="email" autoComplete="email" required />
              <Field
                label="Password"
                id="password"
                name="password"
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
                minLength={isRegister ? 8 : 1}
                required
                hint={isRegister ? "At least 8 characters" : undefined}
              />

              {error && (
                <p role="alert" className="rounded-md bg-clay/10 px-3 py-2 text-sm text-clay">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-pine px-4 py-3 text-sm font-semibold text-white transition hover:bg-pine-dark disabled:opacity-60"
              >
                {loading ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
                {!loading && <ArrowRightIcon className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-muted">
              {isRegister ? "Already keep a log here? " : "New to Waypoint? "}
              <Link
                href={isRegister ? "/login" : "/register"}
                className="font-semibold text-pine underline decoration-pine/30 underline-offset-4 hover:decoration-pine"
              >
                {isRegister ? "Sign in" : "Create an account"}
              </Link>
            </p>

            {!isRegister && (
              <div className="mt-8 rounded-lg border border-mist bg-card/70 px-4 py-3 text-center text-xs leading-5 text-muted">
                <p className="font-semibold text-ink">Demo accounts</p>
                <p className="num">alex@example.com · stranger@example.com · password123</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function BrandMark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-md bg-clay text-white">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M5 18 12 5l7 13" />
        <path d="M8.5 18 12 11l3.5 7" />
      </svg>
    </span>
  );
}

function Field({
  label,
  id,
  name,
  type = "text",
  autoComplete,
  minLength,
  required,
  hint,
}: {
  label: string;
  id: string;
  name: string;
  type?: string;
  autoComplete?: string;
  minLength?: number;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold tracking-wide text-ink uppercase">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        className="w-full rounded-md border border-mist bg-white px-3 py-2.5 text-sm text-ink outline-none transition focus:border-pine focus:ring-2 focus:ring-pine/15"
      />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
